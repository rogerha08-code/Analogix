import { useSyncExternalStore } from "react";

/*
 * RESEÑAS DE CLIENTES (versión local)
 * -----------------------------------
 * Igual que las cuentas, hoy las compras y las reseñas viven SOLO en el navegador (localStorage).
 * Cada compra confirmada genera un código (AX-12345678). Con ese código, y con la sesión iniciada,
 * el cliente puede reseñar los productos de ESA compra, una sola vez por producto.
 * Para que el código se valide desde cualquier dispositivo (y para moderar reseñas) hace falta un backend con base de datos:
 * este módulo está pensado para que solo haya que cambiar estas funciones por llamadas a la API.
 */

export type PurchaseOrder = { code: string; account: string | null; items: string[]; createdAt: string };
export type CustomerReview = { id: string; code: string; product: string; rating: number; text: string; author: string; account: string; createdAt: string };
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export const REVIEW_MIN = 10;
export const REVIEW_MAX = 300;

const ORDERS_KEY = "analogix-orders";
const REVIEWS_KEY = "analogix-customer-reviews";

let orders: PurchaseOrder[] = [];
let reviews: CustomerReview[] = [];
let loaded = false;
const EMPTY: CustomerReview[] = [];
const listeners = new Set<() => void>();

function read<T>(key: string): T[] {
  try { const v = JSON.parse(localStorage.getItem(key) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  orders = read<PurchaseOrder>(ORDERS_KEY);
  reviews = read<CustomerReview>(REVIEWS_KEY);
}
function persist() {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  } catch { /* almacenamiento no disponible */ }
  listeners.forEach(l => l());
}
function subscribe(l: () => void) { load(); listeners.add(l); return () => listeners.delete(l); }

/** "ax 1234 5678", "ax-12345678" y "AX12345678" son el mismo código. */
export function normalizeCode(value: string) {
  const v = value.toUpperCase().replace(/\s+/g, "");
  const m = /^AX-?(\d{8})$/.exec(v);
  return m ? `AX-${m[1]}` : v;
}

/** "María Pérez Gómez" → "María P." (no se publica el apellido completo). */
export function publicAuthor(fullName: string, fallback = "Cliente") {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0).toUpperCase() : "";
  return last ? `${parts[0]} ${last}.` : parts[0]!;
}

/** Se llama al confirmar una compra: guarda el código y los productos comprados. */
export function saveOrder(order: { code: string; account: string | null; items: string[] }) {
  load();
  const code = normalizeCode(order.code);
  if (orders.some(o => o.code === code)) return;
  orders = [...orders, { code, account: order.account, items: [...new Set(order.items)], createdAt: new Date().toISOString() }];
  persist();
}

/** Comprueba un código para la cuenta indicada y devuelve los productos que aún no ha reseñado. */
export function checkPurchaseCode(rawCode: string, account: string): Result<{ code: string; products: string[] }> {
  load();
  const code = normalizeCode(rawCode);
  if (!/^AX-\d{8}$/.test(code)) return { ok: false, error: "El código tiene el formato AX-12345678" };
  const order = orders.find(o => o.code === code);
  if (!order) return { ok: false, error: "No encontramos ese código. Revisa que esté bien escrito." };
  if (order.account && order.account !== account) return { ok: false, error: "Ese código pertenece a otra cuenta." };
  const products = order.items.filter(p => !reviews.some(r => r.code === code && r.product === p));
  if (products.length === 0) return { ok: false, error: "Ya dejaste tu reseña de todos los productos de esta compra." };
  return { ok: true, code, products };
}

export function submitReview(input: { code: string; product: string; rating: number; text: string; author: string; account: string }): Result<{ review: CustomerReview }> {
  const check = checkPurchaseCode(input.code, input.account);
  if (!check.ok) return check;
  if (!check.products.includes(input.product)) return { ok: false, error: "Elige un producto de tu compra." };
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return { ok: false, error: "Elige de 1 a 5 estrellas." };
  const text = input.text.trim().replace(/\s+/g, " ");
  if (text.length < REVIEW_MIN) return { ok: false, error: `Escribe al menos ${REVIEW_MIN} caracteres.` };
  if (text.length > REVIEW_MAX) return { ok: false, error: `Máximo ${REVIEW_MAX} caracteres.` };
  const review: CustomerReview = {
    id: `rv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    code: check.code, product: input.product, rating: input.rating, text, author: publicAuthor(input.author), account: input.account, createdAt: new Date().toISOString(),
  };
  // La compra queda ligada a esta cuenta: nadie más puede usar el mismo código.
  orders = orders.map(o => (o.code === check.code && !o.account ? { ...o, account: input.account } : o));
  reviews = [review, ...reviews];
  persist();
  return { ok: true, review };
}

export function deleteReview(id: string, account: string) {
  load();
  reviews = reviews.filter(r => !(r.id === id && r.account === account));
  persist();
}

/** Todas las reseñas publicadas (las más nuevas primero). */
export function useCustomerReviews(): CustomerReview[] {
  return useSyncExternalStore(subscribe, () => { load(); return reviews; }, () => EMPTY);
}
