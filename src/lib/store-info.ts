import { useSyncExternalStore } from "react";

/*
 * DATOS DEL NEGOCIO (versión local)
 * ---------------------------------
 * Los edita el administrador en /admin → Mi negocio y se muestran en la página /contacto, el pie del inicio
 * y como dirección de «Recogida en tienda».
 */
export type StoreInfo = {
  name: string; about: string; address: string; hours: string;
  phone: string; whatsapp: string; email: string; instagram: string; facebook: string;
};

/** TODO: reemplaza por el número real de la tienda (10 dígitos, ej. 809-555-1234). */
const STORE_PHONE = "809-000-0000";

export const DEFAULT_STORE_INFO: StoreInfo = {
  name: "AnalogixTech",
  about: "Somos AnalogixTech, una tienda dominicana de tecnología especializada en celulares, tablets, relojes inteligentes, audífonos y consolas.\n\nNuestro objetivo es que compres con confianza: precios claros en pesos dominicanos, opciones de almacenamiento para cada presupuesto y atención cercana antes y después de tu compra.",
  address: "Tienda AnalogixTech · San Pedro de Macorís",
  hours: "Lunes a sábado: 9:00 a. m. – 6:00 p. m.\nDomingo: cerrado",
  // Teléfono de la tienda: cámbialo aquí por el número real (o desde /admin → Mi negocio).
  phone: STORE_PHONE, whatsapp: "", email: "AnalogixTech@gmail.com", instagram: "AnalogixTech-RD", facebook: "AnalogixTech-RD",
};

const KEY = "analogix-store-info";
let info: StoreInfo = DEFAULT_STORE_INFO;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (v && typeof v === "object") info = { ...DEFAULT_STORE_INFO, ...v }; } catch { info = DEFAULT_STORE_INFO; }
}
function subscribe(l: () => void) { load(); listeners.add(l); return () => listeners.delete(l); }
export function getStoreInfo() { load(); return info; }
export function useStoreInfo() { return useSyncExternalStore(subscribe, () => { load(); return info; }, () => DEFAULT_STORE_INFO); }
export function saveStoreInfo(next: StoreInfo) {
  load();
  info = next;
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(info)); } catch { ok = false; }
  listeners.forEach(l => l());
  return ok;
}

/** Solo dígitos para enlaces tel: y wa.me (si son 10 dígitos de RD se antepone el 1). */
export const phoneDigits = (v: string) => { const d = v.replace(/\D/g, ""); return d.length === 10 ? `1${d}` : d; };
export const mapsEmbedUrl = (address: string) => `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
export const mapsLinkUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
