import { useSyncExternalStore } from "react";

/*
 * VENTAS (versión local)
 * ----------------------
 * Cada compra confirmada en el checkout se guarda aquí para el Panel de administrador (gráficos, pedidos).
 * Vive en localStorage (en el navegador).
 */

export type SaleStatus = "pendiente" | "preparando" | "enviado" | "entregado" | "cancelado";
export const SALE_STATUSES: SaleStatus[] = ["pendiente", "preparando", "enviado", "entregado", "cancelado"];
export type SaleItem = { id: string; name: string; qty: number; unitDop: number };
export type Sale = {
  code: string; createdAt: string; customer: string; correo: string | null;
  items: SaleItem[]; totalDop: number;
  payment: "tarjeta" | "contra-entrega"; delivery: "domicilio" | "tienda"; provincia: string;
  status: SaleStatus; demo?: boolean;
};

const KEY = "analogix-sales";
let sales: Sale[] = [];
let loaded = false;
const EMPTY: Sale[] = [];
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); sales = Array.isArray(v) ? v : []; } catch { sales = []; }
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(sales)); } catch { /* sin almacenamiento */ }
  listeners.forEach(l => l());
}
function subscribe(l: () => void) { load(); listeners.add(l); return () => listeners.delete(l); }

export function recordSale(sale: Omit<Sale, "status" | "demo">) {
  load();
  sales = [{ ...sale, status: "pendiente" }, ...sales.filter(s => s.code !== sale.code)];
  persist();
}
export function setSaleStatus(code: string, status: SaleStatus) {
  load();
  sales = sales.map(s => (s.code === code ? { ...s, status } : s));
  persist();
}
/** Reemplaza las ventas de ejemplo (demo) por una lista nueva. Las ventas reales no se tocan. */
export function replaceDemoSales(list: Sale[]) {
  load();
  sales = [...list.map(s => ({ ...s, demo: true })), ...sales.filter(s => !s.demo)];
  persist();
}
export function clearDemoSales() { load(); sales = sales.filter(s => !s.demo); persist(); }
export function clearAllSales() { load(); sales = []; persist(); }
export function getSales() { load(); return sales; }
export function useSales() {
  return useSyncExternalStore(subscribe, () => { load(); return sales; }, () => EMPTY);
}

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
export function salesToCSV(list: Sale[]) {
  const head = ["Código", "Fecha", "Cliente", "Correo", "Productos", "Total RD$", "Pago", "Entrega", "Provincia", "Estado"];
  const rows = list.map(s => [s.code, s.createdAt, s.customer, s.correo ?? "", s.items.map(i => `${i.qty}x ${i.name}`).join(" | "), s.totalDop, s.payment, s.delivery, s.provincia, s.status]);
  return [head, ...rows].map(r => r.map(csvCell).join(",")).join("\n");
}

/** Generador pseudoaleatorio con semilla (para que las ventas de ejemplo sean estables). */
function mulberry32(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NAMES = ["María Pérez", "Juan Rodríguez", "Ana Gómez", "Carlos Medina", "Luisa Santos", "Pedro Martínez", "Rosa Peña", "Miguel Díaz", "Carmen Ruiz", "José Almonte"];
const PROVINCES = ["Distrito Nacional", "Santo Domingo", "Santiago", "La Altagracia", "San Cristóbal", "La Vega", "Puerto Plata", "San Pedro de Macorís"];

/** Ventas de ejemplo de los últimos `days` días usando productos reales de la tienda. */
export function generateDemoSales(products: { id: string; name: string; priceDop: number }[], days = 60, now = new Date()): Sale[] {
  if (products.length === 0) return [];
  const rnd = mulberry32(2026);
  // Los primeros productos de la lista se venden más (distribución tipo "top ventas").
  const pick = () => products[Math.min(products.length - 1, Math.floor(Math.pow(rnd(), 2.2) * products.length))]!;
  const out: Sale[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const n = Math.floor(rnd() * 4) + (d < 14 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const date = new Date(now); date.setDate(date.getDate() - d); date.setHours(9 + Math.floor(rnd() * 11), Math.floor(rnd() * 60), 0, 0);
      const lines = 1 + (rnd() < 0.25 ? 1 : 0);
      const items: SaleItem[] = [];
      for (let l = 0; l < lines; l++) { const p = pick(); if (!items.some(i => i.id === p.id)) items.push({ id: p.id, name: p.name, qty: rnd() < 0.15 ? 2 : 1, unitDop: p.priceDop }); }
      const delivery = rnd() < 0.3 ? "tienda" : "domicilio";
      const status: SaleStatus = d > 6 ? (rnd() < 0.05 ? "cancelado" : "entregado") : (["pendiente", "preparando", "enviado", "entregado"] as const)[Math.floor(rnd() * 4)]!;
      out.push({
        code: `AX-DEMO${String(d).padStart(2, "0")}${k}`, createdAt: date.toISOString(), customer: NAMES[Math.floor(rnd() * NAMES.length)]!, correo: null, items,
        totalDop: items.reduce((n2, i) => n2 + i.qty * i.unitDop, 0), payment: rnd() < 0.6 ? "tarjeta" : "contra-entrega", delivery,
        provincia: delivery === "tienda" ? "" : PROVINCES[Math.floor(rnd() * PROVINCES.length)]!, status,
      });
    }
  }
  return out.reverse();
}
