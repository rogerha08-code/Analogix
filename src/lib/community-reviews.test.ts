import { beforeEach, describe, expect, it, vi } from "vitest";

// El módulo guarda estado en memoria: se reinicia en cada prueba.
async function fresh() {
  localStorage.clear();
  vi.resetModules();
  return await import("./community-reviews");
}
const base = { rating: 5, text: "Muy buen teléfono, llegó rápido.", author: "María Pérez", account: "maria@ejemplo.com" };

describe("Reseñas con código de compra", () => {
  beforeEach(() => localStorage.clear());

  it("normaliza el código y acorta el nombre público", async () => {
    const m = await fresh();
    expect(m.normalizeCode(" ax 12345678 ")).toBe("AX-12345678");
    expect(m.normalizeCode("ax12345678")).toBe("AX-12345678");
    expect(m.publicAuthor("María Pérez Gómez")).toBe("María G.");
    expect(m.publicAuthor("Madonna")).toBe("Madonna");
  });

  it("rechaza códigos con mal formato o que no existen", async () => {
    const m = await fresh();
    expect(m.checkPurchaseCode("hola", "a@b.co")).toMatchObject({ ok: false });
    expect(m.checkPurchaseCode("AX-00000000", "a@b.co")).toMatchObject({ ok: false, error: expect.stringContaining("No encontramos") });
  });

  it("publica una reseña con un código válido y solo una vez por producto", async () => {
    const m = await fresh();
    m.saveOrder({ code: "AX-12345678", account: "maria@ejemplo.com", items: ["iPhone 15", "AirPods 4"] });
    const ok = m.checkPurchaseCode("ax-12345678", base.account);
    expect(ok).toMatchObject({ ok: true, products: ["iPhone 15", "AirPods 4"] });
    expect(m.submitReview({ ...base, code: "AX-12345678", product: "iPhone 15" })).toMatchObject({ ok: true });
    // el mismo producto no se puede reseñar otra vez; el otro sí
    expect(m.submitReview({ ...base, code: "AX-12345678", product: "iPhone 15" })).toMatchObject({ ok: false });
    expect(m.checkPurchaseCode("AX-12345678", base.account)).toMatchObject({ ok: true, products: ["AirPods 4"] });
    expect(m.submitReview({ ...base, code: "AX-12345678", product: "AirPods 4" })).toMatchObject({ ok: true });
    expect(m.checkPurchaseCode("AX-12345678", base.account)).toMatchObject({ ok: false, error: expect.stringContaining("Ya dejaste") });
  });

  it("no deja usar el código de otra cuenta y liga las compras de invitado a quien las reseña primero", async () => {
    const m = await fresh();
    m.saveOrder({ code: "AX-11111111", account: "otra@ejemplo.com", items: ["Galaxy S24"] });
    expect(m.checkPurchaseCode("AX-11111111", base.account)).toMatchObject({ ok: false, error: expect.stringContaining("otra cuenta") });
    m.saveOrder({ code: "AX-22222222", account: null, items: ["Redmi Note 13"] });
    expect(m.submitReview({ ...base, code: "AX-22222222", product: "Redmi Note 13" })).toMatchObject({ ok: true });
    expect(m.checkPurchaseCode("AX-22222222", "intruso@ejemplo.com")).toMatchObject({ ok: false });
  });

  it("valida estrellas, largo del texto y el producto", async () => {
    const m = await fresh();
    m.saveOrder({ code: "AX-33333333", account: base.account, items: ["PS5"] });
    const c = { ...base, code: "AX-33333333", product: "PS5" };
    expect(m.submitReview({ ...c, rating: 0 })).toMatchObject({ ok: false });
    expect(m.submitReview({ ...c, text: "corto" })).toMatchObject({ ok: false });
    expect(m.submitReview({ ...c, text: "x".repeat(m.REVIEW_MAX + 1) })).toMatchObject({ ok: false });
    expect(m.submitReview({ ...c, product: "Otro producto" })).toMatchObject({ ok: false });
  });

  it("guarda en localStorage y solo el dueño puede borrar su reseña", async () => {
    const m = await fresh();
    m.saveOrder({ code: "AX-44444444", account: base.account, items: ["Switch OLED"] });
    const r = m.submitReview({ ...base, code: "AX-44444444", product: "Switch OLED" });
    if (!r.ok) throw new Error("debía publicarse");
    expect(JSON.parse(localStorage.getItem("analogix-customer-reviews") ?? "[]")).toHaveLength(1);
    m.deleteReview(r.review.id, "intruso@ejemplo.com");
    expect(JSON.parse(localStorage.getItem("analogix-customer-reviews") ?? "[]")).toHaveLength(1);
    m.deleteReview(r.review.id, base.account);
    expect(JSON.parse(localStorage.getItem("analogix-customer-reviews") ?? "[]")).toHaveLength(0);
  });
});
