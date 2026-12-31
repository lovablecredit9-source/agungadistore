import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {} } }));
import { contextKind, shouldRestore } from "@/lib/sessionSlots";

// Aturan pemilik: login admin di ponsel yang sama tidak boleh membuat pembelian akun Saldo ditolak.
describe("sesi admin dan akun Saldo di satu browser", () => {
  const wallet = "wallet-uid"; const admin = "admin-uid";

  it("halaman toko memakai sesi akun Saldo, halaman /admin memakai sesi admin", () => {
    expect(contextKind("/")).toBe("wallet");
    expect(contextKind("/event-tahun-baru")).toBe("wallet");
    expect(contextKind("/admin/dashboard")).toBe("admin");
    expect(contextKind("/admin/login")).toBe("admin");
    expect(contextKind("/admin-post")).toBe("wallet");
  });

  it("sesi akun Saldo dipulihkan saat browser sedang memakai sesi admin atau tanpa sesi", () => {
    expect(shouldRestore(wallet, admin, admin, true)).toBe(true);
    expect(shouldRestore(wallet, null, admin, true)).toBe(true);
  });

  it("tidak mengganti apa pun bila sesinya sudah benar, belum pernah login, atau tidak ada sesi tersimpan", () => {
    expect(shouldRestore(wallet, wallet, admin, true)).toBe(false);
    expect(shouldRestore(null, admin, admin, true)).toBe(false);
    expect(shouldRestore(wallet, admin, admin, false)).toBe(false);
  });

  it("login akun lain yang sedang berjalan tidak ditimpa sesi lama", () => {
    expect(shouldRestore(wallet, "akun-baru", admin, true)).toBe(false);
  });
});
