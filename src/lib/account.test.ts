import { describe, expect, it } from "vitest";
import { cardBrand, loginUser, logoutUser, registerUser, sha256, toSavedCard, updateProfile } from "./account";

const hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, "0")).join("");

describe("SHA-256 propio (funciona sin HTTPS)", () => {
  it("coincide con los vectores oficiales", () => {
    expect(hex(sha256(new TextEncoder().encode("abc")))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hex(sha256(new Uint8Array(0)))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(hex(sha256(new TextEncoder().encode("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")))).toBe("248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
  });
});

describe("Tarjeta: solo datos seguros", () => {
  it("conserva únicamente titular, vencimiento, marca y últimos 4 dígitos", () => {
    const saved = toSavedCard("4242 4242 4242 4242", "JUAN PEREZ", "08/30");
    expect(saved).toEqual({ holder: "JUAN PEREZ", last4: "4242", expiry: "08/30", brand: "Visa" });
    expect(JSON.stringify(saved)).not.toContain("4242 4242");
    expect(toSavedCard("1234", "X", "01/30")).toBeNull();
  });
  it("detecta la marca", () => {
    expect(cardBrand("5555 5555 5555 4444")).toBe("Mastercard");
    expect(cardBrand("3782 822463 10005")).toBe("American Express");
  });
});

describe("Cuentas", () => {
  const base = { nombre: "Ana Gómez", telefono: "(809) 555-1234", password: "claveSegura1" };
  it("exige aceptar el aviso de responsabilidad", async () => {
    const r = await registerUser({ ...base, correo: "sin-aviso@ejemplo.com", consent: false });
    expect(r.ok).toBe(false);
  });
  it("registra, no guarda la contraseña en claro, y permite iniciar sesión", async () => {
    const r = await registerUser({ ...base, correo: "ana@ejemplo.com", consent: true });
    expect(r.ok).toBe(true);
    expect(localStorage.getItem("analogix-users")).not.toContain("claveSegura1");
    updateProfile({ direccion: "Calle 1" });
    logoutUser();
    expect((await loginUser("ana@ejemplo.com", "mala-clave")).ok).toBe(false);
    expect((await loginUser("ANA@ejemplo.com", "claveSegura1")).ok).toBe(true);
    const stored = JSON.parse(localStorage.getItem("analogix-users")!) as { correo: string; role: string; profile: { direccion: string } }[];
    expect(stored.find(u => u.correo === "ana@ejemplo.com")!.profile.direccion).toBe("Calle 1");
    expect(stored.find(u => u.correo === "ana@ejemplo.com")!.role).toBe("user");
  });
  it("no permite duplicar el correo", async () => {
    const r = await registerUser({ ...base, correo: "ana@ejemplo.com", consent: true });
    expect(r.ok).toBe(false);
  });
});
