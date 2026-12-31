import { describe, expect, it } from "vitest";
import { mustLoginAgain, sessionVerdict } from "../../supabase/functions/_shared/session-check";
import { guestChatOwner } from "@/lib/chatOwner";

// Aturan pemilik: akun yang tampil "sudah login" tidak boleh ditolak "Sesi login diperlukan" saat membeli.
describe("akun hanya dianggap login bila sesi loginnya sah", () => {
  it("sesi login milik akun yang tampil: sah", () => {
    const v = sessionVerdict({ ok: true, via: "auth", visitorId: "purit" }, "purit");
    expect(v).toEqual({ valid: true, linked: true, reason: "ok" });
    expect(mustLoginAgain(v)).toBe(false);
  });
  it("akun lama tanpa login email/Google tetap sah lewat ID akunnya", () => {
    expect(mustLoginAgain(sessionVerdict({ ok: true, via: "legacy", visitorId: "adimuy" }, "adimuy"))).toBe(false);
  });
  it("akun email/Google tanpa sesi (dipulihkan dari daftar tersimpan, atau browser memakai sesi admin): wajib masuk lagi", () => {
    const v = sessionVerdict({ ok: false, code: "auth_required" }, "purit");
    expect(v.reason).toBe("needs_login");
    expect(mustLoginAgain(v)).toBe(true);
  });
  it("sesi login milik akun saldo lain: tidak sah untuk akun yang tampil", () => {
    const v = sessionVerdict({ ok: true, via: "auth", visitorId: "purit" }, "adimuy");
    expect(v.reason).toBe("other_account");
    expect(mustLoginAgain(v)).toBe(true);
  });
  it("akun sudah tidak ada: wajib masuk lagi", () => {
    expect(mustLoginAgain(sessionVerdict({ ok: false, code: "wallet_not_found" }, "x"))).toBe(true);
  });
  it("hasil belum diketahui (koneksi putus) tidak mengeluarkan akun", () => {
    expect(mustLoginAgain(null)).toBe(false);
  });
});

// Aturan pemilik: setelah ganti akun atau logout, chat akun lama tidak tampil lagi.
describe("pemilik percakapan saat tidak ada akun yang login", () => {
  const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
  it("ID perangkat biasa dipakai sebagai tamu", () => {
    expect(guestChatOwner("device-1", false, store())).toBe("device-1");
  });
  it("ID perangkat yang milik sebuah akun saldo tidak membuka chat akun itu", () => {
    const s = store();
    const owner = guestChatOwner("adimuy-id", true, s);
    expect(owner).not.toBe("adimuy-id");
    expect(owner.startsWith("guest-")).toBe(true);
    expect(guestChatOwner("adimuy-id", true, s)).toBe(owner);
  });
  it("sebelum diketahui, tidak ada percakapan yang dimuat", () => {
    expect(guestChatOwner("device-1", null, store())).toBe("");
  });
});
