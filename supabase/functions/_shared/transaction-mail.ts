// Template email transaksi AGUNG ADI STORE (murni, tanpa jaringan, supaya bisa diuji).
// Peristiwa datang dari antrian transaction_email_outbox yang diisi trigger database setelah transaksi tercatat.
// Email ini tidak pernah memuat sandi, OTP, kunci 2FA atau kode cadangan: hanya field di TxPayload yang dipakai.
import { formatWibTime } from "./security-mail.ts";

export type TxEvent =
  | "deposit_created" | "deposit_proof" | "deposit_approved" | "deposit_rejected" | "deposit_cancelled" | "deposit_expired"
  | "purchase" | "balance_added" | "refund"
  | "order_created" | "order_processing" | "order_shipped" | "order_completed" | "order_cancelled" | "order_refunded"
  | "account_status"
  | "membership_gift_received" | "membership_benefit" | "event_reward" | "membership_expiring" | "membership_expired"
  | "seller_order_new" | "seller_order_completed" | "seller_order_cancelled"
  | "admin_deposit_new" | "admin_deposit_proof" | "admin_deposit_closed" | "admin_purchase" | "admin_refund" | "admin_order_new" | "admin_order_issue";

export type TxPayload = {
  ref?: string | null; amount?: number | string | null; method?: string | null; type?: string | null;
  description?: string | null; product?: string | null; variant?: string | null; qty?: number | null;
  store?: string | null; status?: string | null; reason?: string | null; username?: string | null; at?: string | null;
  duration?: string | null; note?: string | null; action?: string | null;
  currency?: string | null; signed?: number | string | null;
};

export const TX_TAGLINE = "Terpercaya • Aman • Mudah";
export const SUPPORT_WA = "085769302532";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const clean = (v: unknown, max = 160) => String(v ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, max);

export function formatRupiah(v: unknown): string {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return "-";
  return "Rp " + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Membership / langganan dikenali dari jenis atau keterangan transaksi saldo. */
export function isMembershipPurchase(p: TxPayload): boolean {
  return /member|premium|langganan|subscription|\bpass\b|sewa bot|slot akun/i.test(`${p.type ?? ""} ${p.description ?? ""}`);
}

export const ACCOUNT_STATUS_SUBJECT = "⚠️ Pemberitahuan Status Akun – AGUNG ADI STORE";

/** Judul email pembelian mengikuti jenis produknya (dari jenis + keterangan transaksi). Urutan = prioritas. */
const PURCHASE_CATEGORIES: Array<[RegExp, string, string, string]> = [
  [/gift membership\+\+/i, "🎁 Gift Membership++ Berhasil Dikirim", "Gift Membership++ terkirim", "Gift Membership++"],
  [/membership\+\+/i, "🔱 Membership++ Berhasil Diaktifkan", "Membership++ aktif", "Membership++"],
  [/gift membership(?!\+)/i, "🎁 Gift Membership Berhasil Dikirim", "Gift Membership terkirim", "Gift Membership"],
  [/gift membership\+/i, "🎁 Gift Membership+ Berhasil Dikirim", "Gift Membership+ terkirim", "Gift Membership+"],
  [/membership\+/i, "💎 Membership+ Berhasil Diaktifkan", "Membership+ aktif", "Membership+"],
  [/fire.?pass/i, "🔥 Fire Pass Berhasil Diaktifkan", "Fire Pass aktif", "Fire Pass"],
  [/server.?luck/i, "🍀 Server Luck Berhasil Diaktifkan", "Server Luck aktif", "Server Luck"],
  [/lucky.?draw/i, "🎟️ Lucky Draw – Pembelian Berhasil", "Pembelian Lucky Draw berhasil", "Lucky Draw"],
  [/voucher/i, "🎟️ Voucher Berhasil Diaktifkan", "Voucher aktif", "Voucher"],
  [/luck.?royale|lucky.?royale|royale|jam hoki|\bspin\b|luck_buy/i, "🎮 Lucky Royale – Pembelian Berhasil", "Pembelian Lucky Royale berhasil", "Lucky Royale"],
  [/anon/i, "🎭 Anon Chat Premium Berhasil Diaktifkan", "Fitur Anon Chat aktif", "Anon Chat"],
  [/apk/i, "📱 APK Premium Berhasil Diaktifkan", "APK Premium aktif", "APK Premium"],
  [/sewa bot|bot_rental|bot telegram|\bbot\b/i, "🤖 Sewa Bot Berhasil", "Sewa bot berhasil", "Sewa Bot"],
  [/storage|penyimpanan/i, "☁️ Storage Berhasil Diaktifkan", "Storage aktif", "Storage"],
  [/streak/i, "🔥 Streak Berhasil Dibeli", "Pembelian Streak berhasil", "Streak"],
  [/gem|💎/i, "💎 Gem Berhasil Dibeli", "Pembelian Gem berhasil", "Gem"],
  [/kredit|credit/i, "💎 Kredit Berhasil Ditambahkan", "Kredit ditambahkan", "Kredit Game"],
  [/bundle|bundel/i, "🎁 Bundle Berhasil Diaktifkan", "Bundle aktif", "Bundle"],
];

export function purchaseCategory(p: TxPayload): { subject: string; heading: string; kind: string } {
  const hay = `${p.type ?? ""} ${p.description ?? ""}`;
  for (const [re, subject, heading, kind] of PURCHASE_CATEGORIES) if (re.test(hay)) return { subject, heading, kind };
  if (isMembershipPurchase(p)) return { subject: "👑 Membership Berhasil Diaktifkan", heading: "Membership / langganan aktif", kind: "Membership / Langganan" };
  return { subject: "🛒 Pembelian Berhasil", heading: "Pembelian berhasil", kind: "Pembelian dengan saldo" };
}

type Spec = { subject: string; heading: string; intro: string; status: string; kind: string; tone: "ok" | "wait" | "bad" };

export function txSpec(event: TxEvent, p: TxPayload): Spec | null {
  const S = (subject: string, heading: string, intro: string, status: string, kind: string, tone: Spec["tone"]): Spec =>
    ({ subject: `${subject} – AGUNG ADI STORE`, heading, intro, status, kind, tone });
  switch (event) {
    case "deposit_created": return S("🧾 Permintaan Deposit Dibuat", "Permintaan deposit dibuat", "Kami menerima permintaan deposit kamu. Saldo belum bertambah sampai pembayaran dikonfirmasi admin.", "Menunggu pembayaran", "Deposit / Top Up", "wait");
    case "deposit_proof": return S("📤 Bukti Pembayaran Diterima", "Bukti pembayaran diterima", "Bukti pembayaran kamu sudah masuk dan sedang diperiksa admin. Saldo bertambah setelah deposit disetujui.", "Sedang diperiksa", "Deposit / Top Up", "wait");
    case "deposit_approved": return S("💰 Deposit Berhasil", "Deposit berhasil", "Deposit kamu disetujui dan saldo sudah ditambahkan ke akun.", "Berhasil, saldo ditambahkan", "Deposit / Top Up", "ok");
    case "deposit_rejected": return S("❌ Deposit Ditolak", "Deposit ditolak", "Deposit kamu ditolak, sehingga saldo tidak bertambah.", "Ditolak", "Deposit / Top Up", "bad");
    case "deposit_cancelled": return S("❌ Deposit Dibatalkan", "Deposit dibatalkan", "Deposit ini dibatalkan, sehingga saldo tidak bertambah.", "Dibatalkan", "Deposit / Top Up", "bad");
    case "deposit_expired": return S("⌛ Deposit Kedaluwarsa", "Deposit kedaluwarsa", "Batas waktu pembayaran habis, sehingga deposit ini tidak diproses.", "Kedaluwarsa", "Deposit / Top Up", "bad");
    case "purchase": {
      const c = purchaseCategory(p);
      return S(c.subject, c.heading, "Pembayaran dengan saldo berhasil dan sudah tercatat di akun kamu.", "Berhasil", c.kind, "ok");
    }
    case "account_status": return { subject: ACCOUNT_STATUS_SUBJECT, heading: "Perubahan status akun", intro: "Kami ingin memberitahukan bahwa terdapat perubahan status pada akun kamu.", status: clean(p.status) || "Status akun berubah", kind: "Status akun", tone: /dibuka kembali|diaktifkan kembali/i.test(String(p.status)) ? "ok" : "bad" };
    case "membership_gift_received": { const tier = /membership\+\+/i.test(String(p.product)) ? "Membership++" : /membership\+/i.test(String(p.product)) ? "Membership+" : "Membership"; return S(`🎁 Kamu Menerima ${tier}`, `Kamu menerima ${tier}`, "Seseorang menghadiahkan membership untuk akun kamu. Masa aktif tier lain tetap aman.", "Aktif", `Gift ${tier}`, "ok"); }
    case "membership_benefit": return S("🎁 Manfaat Membership Berhasil Diklaim", "Manfaat Membership diklaim", "Manfaat berikut sudah masuk ke akun kamu.", "Berhasil diklaim", "Manfaat Membership+", "ok");
    case "event_reward": return S("🎉 Hadiah Event Tahun Baru Berhasil Diklaim", "Hadiah event diklaim", "Hadiah berikut sudah aktif di akun kamu.", "Berhasil diklaim", "Event Tahun Baru 2027", "ok");
    case "membership_expiring": return S("⏳ Membership Kamu Segera Berakhir", "Membership segera berakhir", "Masa aktif membership kamu hampir habis. Perpanjang supaya manfaatnya tidak terputus.", "Segera berakhir", "Membership toko", "wait");
    case "membership_expired": return S("⌛ Membership Kamu Sudah Berakhir", "Membership sudah berakhir", "Masa aktif membership kamu sudah habis. Saldo dan hadiah yang sudah kamu terima tetap aman.", "Berakhir", "Membership toko", "bad");
    case "balance_added": return S("💰 Saldo Berhasil Ditambahkan", "Saldo ditambahkan", "Saldo akun kamu ditambahkan oleh admin.", "Berhasil", "Penambahan saldo", "ok");
    case "refund": return S("↩️ Refund Berhasil", "Refund masuk ke saldo", "Dana dikembalikan ke saldo akun kamu.", "Dana dikembalikan", "Refund", "ok");
    case "order_created": return S("🛒 Pesanan Dibuat", "Pesanan dibuat", "Pembayaran berhasil dan pesanan kamu sudah diteruskan ke penjual.", "Dibayar", "Pesanan produk", "ok");
    case "order_processing": return S("📦 Pesanan Kamu Sedang Diproses", "Pesanan sedang diproses", "Penjual sedang menyiapkan pesanan kamu.", "Diproses", "Pesanan produk", "wait");
    case "order_shipped": return S("🚚 Pesanan Dikirim", "Pesanan dikirim", "Pesanan kamu sudah dikirim oleh penjual. Cek detailnya di menu Pesanan.", "Dikirim", "Pesanan produk", "wait");
    case "order_completed": return S("✅ Pesanan Selesai", "Pesanan selesai", "Pesanan kamu sudah selesai. Terima kasih sudah berbelanja.", "Selesai", "Pesanan produk", "ok");
    case "order_cancelled": return S("❌ Pesanan Dibatalkan", "Pesanan dibatalkan", "Pesanan ini dibatalkan.", "Dibatalkan", "Pesanan produk", "bad");
    case "order_refunded": return S("↩️ Pesanan Di-refund", "Pesanan di-refund", "Dana pesanan ini dikembalikan ke saldo kamu.", "Refund", "Pesanan produk", "ok");
    case "seller_order_new": return S("🛍️ Pesanan Baru di Toko Kamu", "Ada pesanan baru di toko kamu", "Pembeli sudah membayar. Segera proses pesanan ini dari menu toko kamu.", "Dibayar pembeli", "Pesanan toko (seller)", "ok");
    case "seller_order_completed": return S("✅ Pesanan Toko Selesai", "Pesanan toko selesai", "Pesanan ini sudah selesai. Pendapatan mengikuti aturan pencairan toko.", "Selesai", "Pesanan toko (seller)", "ok");
    case "seller_order_cancelled": return S("❌ Pesanan Toko Dibatalkan", "Pesanan toko dibatalkan", "Pesanan ini dibatalkan atau dananya dikembalikan ke pembeli.", clean(p.status) || "Dibatalkan", "Pesanan toko (seller)", "bad");
    case "admin_deposit_new": return S("🔔 Deposit Baru", "Ada deposit baru", "Ada permintaan deposit baru yang menunggu pembayaran.", "Menunggu pembayaran", "Deposit", "wait");
    case "admin_deposit_proof": return S("🔔 Deposit Perlu Diperiksa", "Bukti pembayaran masuk", "Pengguna mengirim bukti pembayaran. Periksa lalu setujui atau tolak di panel admin.", "Perlu diperiksa", "Deposit", "wait");
    case "admin_deposit_closed": return S("🔔 Deposit Ditutup", "Deposit dibatalkan / ditolak", "Sebuah deposit ditutup tanpa penambahan saldo.", clean(p.status) || "Ditutup", "Deposit", "bad");
    case "admin_purchase": return S("🔔 Pembelian Baru", "Ada pembelian baru", "Ada pembelian dengan saldo yang baru tercatat.", "Berhasil", "Pembelian dengan saldo", "ok");
    case "admin_refund": return S("🔔 Refund Tercatat", "Ada refund", "Sebuah refund ke saldo pengguna baru tercatat.", "Refund", "Refund", "wait");
    case "admin_order_new": return S("🔔 Pesanan Baru", "Ada pesanan baru", "Ada pesanan produk baru di toko.", "Dibayar", "Pesanan produk", "ok");
    case "admin_order_issue": return S("🔔 Pesanan Perlu Perhatian", "Pesanan bermasalah / dibatalkan", "Sebuah pesanan dibatalkan, di-refund atau dilaporkan bermasalah.", clean(p.status) || "Perlu diperiksa", "Pesanan produk", "bad");
    default: return null;
  }
}

export function isAdminEvent(event: string): boolean { return event.startsWith("admin_"); }

type Tone = "ok" | "wait" | "bad";
type Layout = { subject: string; name: string; heading: string; intro: string; status: string; tone: Tone; rows: [string, string][]; detailUrl?: string; extraHtml?: string; extraText?: string[] };

/** Satu kerangka HTML untuk semua email transaksi, ringkasan aktivitas dan status akun. */
function render(l: Layout): { subject: string; text: string; html: string } {
  const help = `Butuh bantuan? Hubungi WhatsApp ${SUPPORT_WA}.`;
  const text = [
    `Halo, ${l.name}!`, "", l.heading.toUpperCase(), l.intro, "",
    ...l.rows.map(([k, v]) => `${k}: ${v}`), "", ...(l.extraText ?? []), "",
    l.detailUrl ? `Lihat detail: ${l.detailUrl}` : "", help, "",
    "AGUNG ADI STORE", TX_TAGLINE,
  ].filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n");
  const tone = { ok: ["#ecfdf5", "#047857"], wait: ["#fff7e6", "#92580a"], bad: ["#fef2f2", "#b91c1c"] }[l.tone];
  const tr = l.rows.map(([k, v]) => `<tr><td style="padding:8px 0;font-size:13px;color:#7a7391;vertical-align:top;width:42%">${esc(k)}</td><td style="padding:8px 0;font-size:13px;font-weight:700;color:#1f1b2e;word-break:break-word">${esc(v)}</td></tr>`).join("");
  const button = l.detailUrl ? `<p style="margin:0 0 18px;text-align:center"><a href="${esc(l.detailUrl)}" style="display:inline-block;background:#4f46e5;background-image:linear-gradient(135deg,#2563eb,#7c3aed);color:#ffffff;text-decoration:none;font-weight:800;padding:12px 26px;border-radius:12px">Lihat Detail</a></p>` : "";
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(l.subject)}</title></head>
<body style="margin:0;padding:0;background:#eef2ff;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#1f1b2e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2ff"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #dcd9f7">
<tr><td style="background:#4338ca;background-image:linear-gradient(135deg,#1d4ed8,#6d28d9 55%,#c026d3);padding:26px 24px;text-align:center">
<p style="margin:0;font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff">💜 AGUNG ADI STORE</p>
<p style="margin:6px 0 0;font-size:13px;color:#e0e7ff">${esc(TX_TAGLINE)}</p></td></tr>
<tr><td style="padding:24px 24px 8px">
<p style="margin:0 0 6px;font-size:14px;color:#4a4560">Halo, <b>${esc(l.name)}</b>!</p>
<p style="margin:0 0 8px;font-size:19px;font-weight:800;color:#1f1b2e">${esc(l.heading)}</p>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a4560">${esc(l.intro)}</p>
<p style="margin:0 0 16px"><span style="display:inline-block;background:${tone[0]};color:${tone[1]};font-weight:800;font-size:13px;padding:7px 14px;border-radius:999px">${esc(l.status)}</span></p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f8ff;border:1px solid #e4e4fb;border-radius:14px;margin:0 0 18px"><tr><td style="padding:8px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tr}</table></td></tr></table>
${l.extraHtml ?? ""}${button}
<p style="margin:0 0 14px;font-size:12px;line-height:1.6;color:#7a7391">${esc(help)}</p>
</td></tr>
<tr><td style="padding:16px 24px 24px;text-align:center;border-top:1px solid #ececfb">
<p style="margin:0;font-weight:800;color:#4338ca">💜 AGUNG ADI STORE</p>
<p style="margin:4px 0 0;font-size:12px;color:#7a7391">${esc(TX_TAGLINE)}</p>
<p style="margin:10px 0 0;font-size:11px;color:#a39cb8">Email ini dikirim otomatis. Mohon tidak membalas email ini.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: l.subject, text, html };
}

export function buildTransactionEmail(event: TxEvent, p: TxPayload, opts: { name?: string | null; detailUrl?: string } = {}): { subject: string; text: string; html: string } | null {
  const spec = txSpec(event, p);
  if (!spec) return null;
  const admin = isAdminEvent(event);
  const name = clean(opts.name, 40) || (admin ? "Admin" : "Pelanggan");
  const when = formatWibTime(p.at ? new Date(p.at) : new Date());
  if (event === "account_status") {
    const rows: [string, string][] = [
      ["Status", spec.status], ["Alasan", clean(p.reason, 240) || "-"], ["Waktu", when],
      ...(p.duration ? [["Durasi", clean(p.duration, 80)] as [string, string]] : []),
      ["Keterangan", clean(p.note, 240) || "-"],
    ];
    const appeal = "Jika kamu merasa tindakan ini tidak tepat, silakan menghubungi admin melalui saluran bantuan resmi untuk mengajukan banding.";
    return render({
      subject: spec.subject, name, heading: spec.heading, intro: spec.intro, status: spec.status, tone: spec.tone, rows, detailUrl: opts.detailUrl,
      extraText: [appeal], extraHtml: `<p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#4a4560">${esc(appeal)}</p>`,
    });
  }
  if (event.startsWith("membership_")) {
    const rows: [string, string][] = [["Jenis", spec.kind], ["Paket / manfaat", clean(p.product) || "-"]];
    if (p.description) rows.push([event === "membership_benefit" ? "Isi" : "Keterangan", clean(p.description, 200)]);
    if (p.username && event === "membership_gift_received") rows.push(["Dari", "@" + clean(p.username, 40)]);
    if (p.duration) rows.push([event === "membership_expired" ? "Berakhir" : "Aktif sampai", clean(p.duration, 60)]);
    if (p.ref) rows.push(["Nomor referensi", clean(p.ref, 60)]);
    rows.push(["Status", spec.status], ["Tanggal", when]);
    return render({ subject: spec.subject, name, heading: spec.heading, intro: spec.intro, status: spec.status, tone: spec.tone, rows, detailUrl: opts.detailUrl });
  }
  const product = clean(p.product || p.description) || "-";
  const rows: [string, string][] = [
    ["Jenis transaksi", spec.kind],
    ["Nomor referensi", clean(p.ref, 60) || "-"],
    ["Produk / keterangan", product + (p.variant ? ` (${clean(p.variant, 60)})` : "") + (p.qty && Number(p.qty) > 1 ? ` × ${Number(p.qty)}` : "")],
    ["Jumlah", String(p.qty && Number(p.qty) > 0 ? Number(p.qty) : 1)],
    ["Nominal", formatRupiah(p.amount)],
    ["Status", spec.status],
    ["Tanggal", when],
    ["Metode pembayaran", clean(p.method, 40) || "-"],
  ];
  if (p.store) rows.push(["Toko", clean(p.store, 60)]);
  if (admin && p.username) rows.push(["Pengguna", clean(p.username, 40)]);
  if (p.reason && /deposit_(rejected|cancelled|expired)|admin_deposit_closed/.test(event)) rows.push(["Alasan", clean(p.reason, 200)]);
  return render({ subject: spec.subject, name, heading: spec.heading, intro: spec.intro, status: spec.status, tone: spec.tone, rows, detailUrl: opts.detailUrl });
}

// ===== Ringkasan aktivitas Gem / Kredit / hadiah =====
export type ActivityItem = { currency?: string | null; signed?: number | string | null; type?: string | null; description?: string | null; ref?: string | null; at?: string | null };

const ACTIVITY_FEATURES: Array<[RegExp, string, string]> = [
  [/fire.?pass/i, "Fire Pass", "🔥"],
  [/server.?luck|luck_buy/i, "Server Luck", "🍀"],
  [/lucky.?draw/i, "Lucky Draw", "🎟️"],
  [/voucher/i, "Voucher", "🎟️"],
  [/royale|lucky wheel|\bspin\b|slot|mystery|box|mine/i, "Lucky Royale", "🎮"],
  [/anon/i, "Anon Chat", "🎭"],
  [/storage/i, "Storage", "☁️"],
  [/streak|freeze|expansion|power-?up|flash/i, "Streak", "🔥"],
  [/battle|pvp/i, "Battle", "⚔️"],
  [/quest|reward|bonus|earn|leaderboard|gift|hadiah|jackpot|win/i, "Hadiah", "🎁"],
];

export function activityFeature(i: ActivityItem): { name: string; icon: string } {
  const hay = `${i.type ?? ""} ${i.description ?? ""}`;
  for (const [re, name, icon] of ACTIVITY_FEATURES) if (re.test(hay)) return { name, icon };
  return { name: String(i.currency || "Akun"), icon: "🧾" };
}

export function formatActivityAmount(i: ActivityItem): string {
  const n = Math.round(Number(i.signed));
  if (!Number.isFinite(n)) return "-";
  const abs = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const unit = i.currency === "Saldo" ? `Rp ${abs}` : `${abs} ${clean(i.currency, 12) || ""}`.trim();
  return `${n < 0 ? "−" : "+"}${unit}`;
}

export function activitySubject(items: ActivityItem[]): string {
  if (items.length !== 1) return "🧾 Ringkasan Transaksi & Hadiah – AGUNG ADI STORE";
  const it = items[0]; const f = activityFeature(it); const gain = Number(it.signed) > 0;
  if (f.name === "Voucher") return "🎟️ Voucher Berhasil Diaktifkan – AGUNG ADI STORE";
  if (gain && it.currency === "Kredit") return "💎 Kredit Berhasil Ditambahkan – AGUNG ADI STORE";
  if (gain) return `🎁 Hadiah Berhasil Diterima – AGUNG ADI STORE`;
  if (f.name === "Lucky Royale") return "🎮 Lucky Royale – Pembelian Berhasil";
  return `${f.icon} ${f.name} – Transaksi Berhasil – AGUNG ADI STORE`;
}

/** Satu email untuk satu atau beberapa mutasi Gem/Kredit/hadiah milik SATU akun. Tidak pernah memuat isi chat. */
export function buildActivityEmail(items: ActivityItem[], opts: { name?: string | null; detailUrl?: string } = {}): { subject: string; text: string; html: string } | null {
  const list = items.filter((i) => Number.isFinite(Number(i.signed)) && Number(i.signed) !== 0).slice(0, 40);
  if (!list.length) return null;
  const name = clean(opts.name, 40) || "Pelanggan";
  const line = (i: ActivityItem) => {
    const f = activityFeature(i);
    return { title: `${f.icon} ${f.name}`, desc: clean(i.description, 90) || clean(i.type, 40) || "-", amount: formatActivityAmount(i), when: formatWibTime(i.at ? new Date(i.at) : new Date()), gain: Number(i.signed) > 0 };
  };
  const lines = list.map(line);
  const single = lines.length === 1;
  const rows: [string, string][] = single
    ? [["Jenis transaksi", lines[0].title], ["Nomor referensi", clean(list[0].ref, 60) || "-"], ["Produk / keterangan", lines[0].desc], ["Jumlah", lines[0].amount], ["Status", "Berhasil"], ["Tanggal", lines[0].when], ["Metode pembayaran", clean(list[0].currency, 20) || "-"]]
    : [["Jumlah transaksi", String(lines.length)], ["Periode", `${lines[0].when} – ${lines[lines.length - 1].when}`], ["Status", "Semua tercatat berhasil"]];
  const tableText = single ? [] : lines.map((l) => `• ${l.title} | ${l.desc} | ${l.amount} | ${l.when}`);
  const tableHtml = single ? "" : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border:1px solid #e4e4fb;border-radius:14px">${lines.map((l, idx) => `<tr><td style="padding:10px 14px;${idx ? "border-top:1px solid #efeffb;" : ""}font-size:13px;color:#1f1b2e"><b>${esc(l.title)}</b><br><span style="color:#6b6480">${esc(l.desc)}</span><br><span style="font-size:11px;color:#a39cb8">${esc(l.when)}</span></td><td align="right" style="padding:10px 14px;${idx ? "border-top:1px solid #efeffb;" : ""}font-size:13px;font-weight:800;white-space:nowrap;color:${l.gain ? "#047857" : "#1f1b2e"}">${esc(l.amount)}</td></tr>`).join("")}</table>`;
  return render({
    subject: activitySubject(list), name,
    heading: single ? (lines[0].gain ? "Hadiah / saldo masuk ke akun" : "Transaksi berhasil") : "Ringkasan transaksi & hadiah",
    intro: single ? "Transaksi berikut sudah tercatat di akun kamu." : "Berikut transaksi dan hadiah terbaru yang sudah tercatat di akun kamu.",
    status: "Berhasil", tone: "ok", rows, detailUrl: opts.detailUrl, extraText: tableText, extraHtml: tableHtml,
  });
}
