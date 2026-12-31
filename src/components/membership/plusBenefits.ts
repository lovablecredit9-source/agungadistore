import type { PlusConfig } from "@/hooks/useStorePlus";

const rp = (n: number) => "Rp" + Math.max(0, Math.round(Number(n) || 0)).toLocaleString("id-ID");
export const formatRp = rp;

export interface PlusBenefit { key: string; icon: string; name: string; desc: string; enabled: boolean }

/** Daftar manfaat Membership+ dari pengaturan server. Manfaat yang dimatikan admin ditandai nonaktif, tidak pernah "Aktif". */
export function buildPlusBenefits(c: PlusConfig): PlusBenefit[] {
  const box = [c.giftbox_credits > 0 && `${c.giftbox_credits} Kredit Game`, c.giftbox_gems > 0 && `${c.giftbox_gems} Gems`,
    c.giftbox_storage_mb > 0 && `${c.giftbox_storage_mb} MB Storage Musik`, c.giftbox_voucher_amount > 0 && `voucher ${rp(c.giftbox_voucher_amount)}`].filter(Boolean).join(" + ");
  const monthly = [c.monthly_gems > 0 && `${c.monthly_gems} Gems`, c.monthly_credits > 0 && `${c.monthly_credits} Kredit Game`].filter(Boolean).join(" + ");
  return [
    { key: "all", icon: "👑", name: "Semua manfaat Premium Toko", desc: "Voucher harian, badge, chat prioritas dan manfaat Premium lain yang sedang aktif.", enabled: true },
    { key: "discount", icon: "💰", name: `Diskon produk ${c.discount_pct}%`, desc: `Untuk produk toko resmi berlabel Membership+, maksimal ${rp(c.discount_max)} per transaksi${c.discount_min_purchase > 0 ? `, belanja minimal ${rp(c.discount_min_purchase)}` : ""}. Tidak digabung dengan Flash Sale${c.discount_stack_voucher ? "" : " atau voucher"}.`, enabled: c.discount_enabled && c.discount_pct > 0 },
    { key: "vouchers", icon: "🎟️", name: `${c.voucher_count} voucher ${rp(c.voucher_amount)} per bulan`, desc: `Belanja minimal ${rp(c.voucher_min_purchase)}, satu voucher per transaksi, berlaku ${c.voucher_valid_days} hari.`, enabled: c.vouchers_enabled && c.voucher_count > 0 && c.voucher_amount > 0 },
    { key: "flash", icon: "⚡", name: `Flash Sale ${c.flash_early_minutes} menit lebih awal`, desc: "Untuk Flash Sale yang dibuka lebih awal bagi member.", enabled: c.flash_early_minutes > 0 },
    { key: "chat", icon: "💬", name: "Chat prioritas tertinggi", desc: "Tiket kamu diberi label 💎 MEMBERSHIP+ PRIORITY dan berada di antrean paling atas.", enabled: c.chat_priority },
    { key: "giftbox", icon: "🎁", name: "Gift Box bulanan", desc: box ? `Isi tetap, tanpa undian: ${box}.` : "Isi belum diatur admin.", enabled: c.giftbox_enabled && !!box },
    { key: "weekly", icon: "🎮", name: `Bonus ${c.weekly_credits} Kredit Game per minggu`, desc: "Klaim sekali setiap minggu (reset Senin).", enabled: c.weekly_enabled && c.weekly_credits > 0 },
    { key: "monthly", icon: "💎", name: `Bonus bulanan ${monthly || "-"}`, desc: "Klaim sekali setiap bulan kalender.", enabled: c.monthly_enabled && !!monthly },
    { key: "badge", icon: "✨", name: "Badge & label 💎 MEMBERSHIP+", desc: "Tampil di akun, tiket bantuan dan chat toko.", enabled: true },
  ];
}

/** Paket Membership+ yang harganya tidak lebih mahal dari Premium Toko berdurasi sama: perlu diperiksa admin. */
export function tierPriceWarnings(plans: { name: string; tier?: string | null; duration_days: number; price: number; is_active?: boolean }[]): string[] {
  const active = plans.filter((p) => p.is_active !== false);
  const out: string[] = [];
  for (const plus of active.filter((p) => p.tier === "plus")) {
    for (const prem of active.filter((p) => (p.tier || "premium") === "premium" && p.duration_days === plus.duration_days)) {
      if (plus.price <= prem.price) out.push(`${plus.name} (${rp(plus.price)}) tidak lebih mahal dari ${prem.name} (${rp(prem.price)}) dengan durasi sama.`);
    }
  }
  return out;
}
