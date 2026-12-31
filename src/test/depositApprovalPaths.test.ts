import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");

// Aturan pemilik: bonus deposit (10%, atau 30%/50% untuk Membership+/++) sama di semua jalur persetujuan,
// dan layar menampilkan angka yang sama dengan yang diberikan server.
describe("satu aturan persetujuan deposit", () => {
  it("bot Telegram dan WhatsApp menyetujui deposit lewat server, tanpa menghitung bonus sendiri", () => {
    const tg = read("supabase/functions/telegram-webhook/index.ts");
    const start = tg.indexOf("async function ownerApproveDeposit(");
    const body = tg.slice(start, tg.indexOf("// ===== Broadcast =====", start));
    expect(body).toContain('rpc("process_deposit_atomic"');
    expect(body).not.toMatch(/add_topup_bonus_to_saldo_in|from\("user_balances"\)\.update|from\("deposits"\)\.update|\* 0\.1/);

    const wa = read("supabase/functions/public-api/index.ts");
    const a = wa.indexOf('case "confirm_deposit"');
    const waBody = wa.slice(a, wa.indexOf('case "account_card"', a));
    expect(waBody).toContain('rpc("process_deposit_atomic"');
    expect(waBody).not.toMatch(/add_topup_bonus_to_saldo_in|bonusPct = isEwallet/);
  });

  it("perkiraan bonus di layar deposit dihitung server per akun atau per deposit", () => {
    expect(read("src/components/deposit/DepositSummary.tsx")).toContain('rpc("get_member_deposit_preview"');
    expect(read("supabase/functions/create-deposit/index.ts")).not.toContain('"get_deposit_bonus_preview"');
    expect(read("src/components/deposit/PremiumDepositModal.tsx")).toMatch(/useDepositPreview\(amount, !error && !created, \{ visitorId \}\)/);
    expect(read("src/components/deposit/AdminDepositReview.tsx")).toContain("{ depositId }");
  });
});
