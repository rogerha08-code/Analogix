import { useSyncExternalStore } from "react";

/*
 * CUENTAS DE USUARIO (versión local)
 * ----------------------------------
 * Esta tienda todavía no tiene servidor ni base de datos, así que las cuentas viven SOLO en el navegador
 * de cada persona (localStorage). Sirve para registrarse, iniciar sesión y autocompletar el pago en ese mismo equipo.
 * Para cuentas reales (que funcionen en cualquier dispositivo) hace falta un backend con base de datos.
 *
 * SEGURIDAD DE LA TARJETA: NUNCA se guarda el número completo ni el CVV.
 * Solo se guarda lo que es seguro mostrar: titular, vencimiento, marca y últimos 4 dígitos.
 * El número completo y el CVV los autocompleta el propio navegador (los campos usan autocomplete cc-*).
 * Para guardar tarjetas de verdad hay que usar la pasarela de pago (CardNET, Azul, Stripe...) que las tokeniza.
 */

export const CONSENT_VERSION = "2026-11";

/*
 * AVISO DE RESPONSABILIDAD Y CONSENTIMIENTO — borrador.
 * Pide a un abogado que lo revise y lo adapte a tu negocio y a la Ley núm. 172-13 de protección de datos personales de RD antes de publicar.
 */
export const CONSENT_SECTIONS: { title: string; paragraphs: string[] }[] = [
  { title: "Objeto y aceptación", paragraphs: [
    "El presente aviso regula la creación y el uso de la cuenta de usuario de AnalogixTech (en lo adelante, «la Tienda»).",
    "Al crear una cuenta o iniciar sesión, el usuario declara que ha leído, comprendido y aceptado íntegramente este aviso de responsabilidad y consentimiento.",
  ] },
  { title: "Datos que se recopilan", paragraphs: [
    "La Tienda recopila los datos que el usuario introduce de forma voluntaria: nombre y apellido, correo electrónico, número de teléfono, dirección de entrega, provincia y municipio.",
    "En cuanto a las tarjetas de pago, únicamente se conservan el nombre del titular, la fecha de vencimiento, la marca y los últimos cuatro dígitos del número, con el fin exclusivo de identificar la tarjeta y facilitar el pago.",
  ] },
  { title: "Finalidad del tratamiento", paragraphs: [
    "Los datos se utilizan para autocompletar los formularios de compra y entrega cuando el usuario inicia sesión, para gestionar y entregar sus pedidos y para comunicarse con él sobre el estado de los mismos.",
    "Los datos no serán vendidos ni cedidos a terceros con fines comerciales, salvo los proveedores estrictamente necesarios para procesar el pago o entregar el pedido, o cuando una autoridad competente lo exija conforme a la ley.",
  ] },
  { title: "Datos de tarjeta y seguridad del pago", paragraphs: [
    "El número completo de la tarjeta y el código de seguridad (CVV) nunca se almacenan. El usuario deberá ingresarlos cada vez que desee pagar con tarjeta.",
    "Los pagos se procesan a través de medios de pago autorizados, sujetos a sus propias condiciones de seguridad y a las de la entidad emisora de la tarjeta.",
  ] },
  { title: "Veracidad de la información y responsabilidad del usuario", paragraphs: [
    "El usuario se compromete a proporcionar información verdadera, completa y actualizada, y es el único responsable de los perjuicios que puedan derivarse de datos erróneos o desactualizados, incluidos retrasos o fallos en la entrega.",
    "El usuario debe mantener su contraseña en estricta confidencialidad, utilizar una contraseña segura y cerrar sesión al terminar cuando use equipos compartidos o públicos. Toda actividad realizada con su sesión iniciada se presumirá realizada por él.",
  ] },
  { title: "Limitación de responsabilidad de la Tienda", paragraphs: [
    "La Tienda adopta medidas razonables para proteger la información de sus usuarios; sin embargo, no será responsable por accesos no autorizados a la cuenta que sean consecuencia de la negligencia del usuario, tales como compartir su contraseña, dejar la sesión abierta en un equipo ajeno o utilizar dispositivos sin protección.",
    "Tampoco responderá por interrupciones del servicio o pérdidas de información originadas por causas ajenas a su control. Lo anterior se entiende sin perjuicio de los derechos irrenunciables que la ley reconoce a los consumidores.",
  ] },
  { title: "Derechos del titular de los datos", paragraphs: [
    "De conformidad con la Ley núm. 172-13 sobre Protección Integral de los Datos Personales de la República Dominicana, el usuario puede acceder a sus datos, rectificarlos, actualizarlos y solicitar su eliminación en cualquier momento.",
    "Estos derechos pueden ejercerse directamente desde la sección «Mi cuenta» o contactando a la Tienda por sus canales de atención.",
  ] },
  { title: "Conservación y eliminación", paragraphs: [
    "Los datos se conservarán mientras la cuenta permanezca activa. Cuando el usuario elimine su cuenta, se borrarán los datos personales y de pago asociados a ella, salvo aquellos que la Tienda deba conservar por obligación legal.",
  ] },
  { title: "Modificaciones", paragraphs: [
    "La Tienda podrá actualizar este aviso cuando sea necesario. Los cambios sustanciales se comunicarán al usuario y podrán requerir una nueva aceptación para continuar utilizando la cuenta.",
  ] },
  { title: "Consentimiento", paragraphs: [
    "Al marcar la casilla de aceptación y crear su cuenta, el usuario otorga su consentimiento libre, expreso e informado para el tratamiento de sus datos en los términos aquí descritos.",
  ] },
];

export type SavedCard = { holder: string; last4: string; expiry: string; brand: string };
export type Profile = { nombre: string; telefono: string; direccion: string; provincia: string; municipio: string; card: SavedCard | null };
export type Role = "user" | "admin";
export type AccountUser = { correo: string; profile: Profile; consentAt: string; role: Role };

/*
 * ADMINISTRADOR
 * -------------
 * Cada cuenta tiene un rol ("user" | "admin"). Esta cuenta se siembra automáticamente como admin.
 * Solo se guarda la sal y el hash de la contraseña (nunca la contraseña en texto).
 */
export const ADMIN_EMAIL = "rogersavinon@gmail.com";
const ADMIN_SEED = { salt: "RwzJWAW+IYwJ+k0Soyp2zQ==", hash: "i4FT6/2cKUa7Xo+oxJV4OEgk02T1H/fyhRWCGbA2geQ=" };
export const isAdmin = (user: AccountUser | null | undefined) => user?.role === "admin";

type UserRecord = Omit<AccountUser, "role"> & { role?: Role; salt: string; hash: string; consentVersion: string; createdAt: string };
type Result = { ok: true } | { ok: false; error: string };

const USERS_KEY = "analogix-users";
const SESSION_KEY = "analogix-session";

export const emptyProfile: Profile = { nombre: "", telefono: "", direccion: "", provincia: "", municipio: "", card: null };

let users: UserRecord[] = [];
let session: string | null = null;
let loaded = false;
let view: AccountUser | null = null;
const listeners = new Set<() => void>();

const normEmail = (v: string) => v.trim().toLowerCase();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { users = JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]"); } catch { users = []; }
  seedAdmin();
  try { session = localStorage.getItem(SESSION_KEY); } catch { session = null; }
  refresh();
}
function seedAdmin() {
  const now = new Date().toISOString();
  const found = users.find(u => u.correo === ADMIN_EMAIL);
  if (found) { found.role = "admin"; return; }
  users = [...users, { correo: ADMIN_EMAIL, ...ADMIN_SEED, role: "admin", createdAt: now, consentAt: now, consentVersion: CONSENT_VERSION, profile: { ...emptyProfile, nombre: "Roger Savinon" } }];
}
function refresh() {
  const rec = users.find(u => u.correo === session);
  view = rec ? { correo: rec.correo, profile: rec.profile, consentAt: rec.consentAt, role: rec.role ?? "user" } : null;
}
function persist() {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    if (session) localStorage.setItem(SESSION_KEY, session); else localStorage.removeItem(SESSION_KEY);
  } catch { /* almacenamiento no disponible */ }
  refresh();
  listeners.forEach(l => l());
}
function subscribe(l: () => void) { load(); listeners.add(l); return () => listeners.delete(l); }

/* ---------- Contraseña: SHA-256 iterado con sal aleatoria (nunca se guarda la contraseña) ---------- */
// Implementación propia en JS para que funcione también fuera de HTTPS (crypto.subtle solo existe en contextos seguros).

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

const PRIMES = (() => { const out: number[] = []; for (let n = 2; out.length < 64; n++) if (out.every(p => n % p)) out.push(n); return out; })();
const frac32 = (x: number) => Math.floor((x - Math.floor(x)) * 2 ** 32) >>> 0;
const K = PRIMES.map(p => frac32(Math.cbrt(p)));
const H0 = PRIMES.slice(0, 8).map(p => frac32(Math.sqrt(p)));
const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256(data: Uint8Array): Uint8Array {
  const len = data.length;
  const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  padded.set(data);
  padded[len] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor((len * 8) / 2 ** 32));
  view.setUint32(padded.length - 4, (len * 8) >>> 0);
  const h = H0.slice();
  const w = new Uint32Array(64);
  for (let off = 0; off < padded.length; off += 64) {
    for (let t = 0; t < 16; t++) w[t] = view.getUint32(off + t * 4);
    for (let t = 16; t < 64; t++) {
      const w15 = w[t - 15]!, w2 = w[t - 2]!;
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
      w[t] = (w[t - 16]! + s0 + w[t - 7]! + s1) >>> 0;
    }
    let [A, B, C, D, E, F, G, H] = h as [number, number, number, number, number, number, number, number];
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const ch = (E & F) ^ (~E & G);
      const t1 = (H + S1 + ch + K[t]! + w[t]!) >>> 0;
      const S0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const maj = (A & B) ^ (A & C) ^ (B & C);
      const t2 = (S0 + maj) >>> 0;
      H = G; G = F; F = E; E = (D + t1) >>> 0; D = C; C = B; B = A; A = (t1 + t2) >>> 0;
    }
    h[0] = (h[0]! + A) >>> 0; h[1] = (h[1]! + B) >>> 0; h[2] = (h[2]! + C) >>> 0; h[3] = (h[3]! + D) >>> 0;
    h[4] = (h[4]! + E) >>> 0; h[5] = (h[5]! + F) >>> 0; h[6] = (h[6]! + G) >>> 0; h[7] = (h[7]! + H) >>> 0;
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  h.forEach((v, i) => ov.setUint32(i * 4, v));
  return out;
}

const concat = (...parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const ROUNDS = 40_000;

async function hashPassword(password: string, saltB64: string) {
  const salt = fromB64(saltB64);
  const pw = new TextEncoder().encode(password);
  let digest = sha256(concat(salt, pw));
  for (let i = 0; i < ROUNDS; i++) digest = sha256(concat(digest, salt, pw));
  return toB64(digest);
}

const randomBytes = (n: number) => {
  const out = new Uint8Array(n);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(out);
  else for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
  return out;
};

/* ---------- Utilidades de tarjeta (solo datos seguros) ---------- */

export function cardBrand(number: string) {
  const d = number.replace(/\D/g, "");
  if (/^4/.test(d)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "American Express";
  if (/^6/.test(d)) return "Discover";
  return "Tarjeta";
}
/** Convierte el número completo en la versión segura. El número completo NO se conserva. */
export function toSavedCard(number: string, holder: string, expiry: string): SavedCard | null {
  const d = number.replace(/\D/g, "");
  if (d.length < 15) return null;
  return { holder: holder.trim(), last4: d.slice(-4), expiry, brand: cardBrand(d) };
}

/* ---------- Acciones ---------- */

function current(): UserRecord | undefined { return users.find(u => u.correo === session); }

export async function registerUser(input: { nombre: string; correo: string; telefono: string; password: string; consent: boolean }): Promise<Result> {
  load();
  const correo = normEmail(input.correo);
  if (!input.consent) return { ok: false, error: "Debes aceptar el aviso de responsabilidad para crear tu cuenta" };
  if (input.nombre.trim().split(/\s+/).filter(Boolean).length < 2) return { ok: false, error: "Escribe tu nombre y apellido" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return { ok: false, error: "Correo electrónico no válido" };
  if (input.password.length < 8) return { ok: false, error: "La contraseña debe tener al menos 8 caracteres" };
  if (users.some(u => u.correo === correo)) return { ok: false, error: "Ya existe una cuenta con ese correo. Inicia sesión." };
  try {
    const salt = toB64(randomBytes(16));
    const hash = await hashPassword(input.password, salt);
    const now = new Date().toISOString();
    users = [...users, { correo, role: "user", salt, hash, createdAt: now, consentAt: now, consentVersion: CONSENT_VERSION, profile: { ...emptyProfile, nombre: input.nombre.trim(), telefono: input.telefono } }];
    session = correo;
    persist();
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "No se pudo crear la cuenta" }; }
}

export async function loginUser(correoRaw: string, password: string): Promise<Result> {
  load();
  const rec = users.find(u => u.correo === normEmail(correoRaw));
  try {
    // Misma respuesta si el correo no existe o la contraseña falla (no revela qué cuentas existen).
    if (!rec || (await hashPassword(password, rec.salt)) !== rec.hash) return { ok: false, error: "Correo o contraseña incorrectos" };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "No se pudo iniciar sesión" }; }
  session = rec.correo;
  persist();
  return { ok: true };
}

export function logoutUser() { session = null; persist(); }

export function updateProfile(patch: Partial<Profile>) {
  const rec = current();
  if (!rec) return;
  rec.profile = { ...rec.profile, ...patch };
  persist();
}

export function deleteAccount() {
  users = users.filter(u => u.correo !== session);
  session = null;
  persist();
}

/** Usuario con sesión iniciada (fuera de React). */
export function getAccountUser() { load(); return view; }

export function useAccount() {
  const user = useSyncExternalStore(subscribe, () => { load(); return view; }, () => null);
  return { user };
}
