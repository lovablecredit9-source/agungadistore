// Template email transaksi AGUNG ADI STORE (murni, tanpa jaringan, supaya bisa diuji).
// Peristiwa datang dari antrian transaction_email_outbox yang diisi trigger database setelah transaksi tercatat.
// Email ini tidak pernah memuat sandi, OTP, kunci 2FA atau kode cadangan: hanya field di TxPayload yang dipakai.
import { formatWibTime } from "./security-mail.ts";

export type TxEvent =
  | "deposit_created" | "deposit_proof" | "deposit_approved" | "deposit_rejected" | "deposit_cancelled" | "deposit_expired"
  | "purchase" | "balance_added" | "refund"
  | "order_created" | "order_processing" | "order_shipped" | "order_completed" | "order_cancelled" | "order_refunded"
  | "admin_deposit_new" | "admin_deposit_proof" | "admin_deposit_closed" | "admin_purchase" | "admin_refund" | "admin_order_new" | "admin_order_issue";

export type TxPayload = {
  ref?: string | null; amount?: number | string | null; method?: string | null; type?: string | null;
  description?: string | null; product?: string | null; variant?: string | null; qty?: number | null;
  store?: string | null; status?: string | null; reason?: string | null; username?: string | null; at?: string | null;
};

export const TX_TAGLINE = "Belanja Digital Mudah, Cepat, dan Aman.";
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
    case "purchase": return isMembershipPurchase(p)
      ? S("👑 Membership Berhasil Diaktifkan", "Membership / langganan aktif", "Pembayaran dengan saldo berhasil dan layanan kamu sudah aktif.", "Berhasil", "Membership / Langganan", "ok")
      : S("🛒 Pembelian Berhasil", "Pembelian berhasil", "Pembayaran dengan saldo berhasil dan sudah tercatat.", "Berhasil", "Pembelian dengan saldo", "ok");
    case "balance_added": return S("💰 Saldo Berhasil Ditambahkan", "Saldo ditambahkan", "Saldo akun kamu ditambahkan oleh admin.", "Berhasil", "Penambahan saldo", "ok");
    case "refund": return S("↩️ Refund Berhasil", "Refund masuk ke saldo", "Dana dikembalikan ke saldo akun kamu.", "Dana dikembalikan", "Refund", "ok");
    case "order_created": return S("🛒 Pesanan Dibuat", "Pesanan dibuat", "Pembayaran berhasil dan pesanan kamu sudah diteruskan ke penjual.", "Dibayar", "Pesanan produk", "ok");
    case "order_processing": return S("📦 Pesanan Kamu Sedang Diproses", "Pesanan sedang diproses", "Penjual sedang menyiapkan pesanan kamu.", "Diproses", "Pesanan produk", "wait");
    case "order_shipped": return S("🚚 Pesanan Dikirim", "Pesanan dikirim", "Pesanan kamu sudah dikirim oleh penjual. Cek detailnya di menu Pesanan.", "Dikirim", "Pesanan produk", "wait");
    case "order_completed": return S("✅ Pesanan Selesai", "Pesanan selesai", "Pesanan kamu sudah selesai. Terima kasih sudah berbelanja.", "Selesai", "Pesanan produk", "ok");
    case "order_cancelled": return S("❌ Pesanan Dibatalkan", "Pesanan dibatalkan", "Pesanan ini dibatalkan.", "Dibatalkan", "Pesanan produk", "bad");
    case "order_refunded": return S("↩️ Pesanan Di-refund", "Pesanan di-refund", "Dana pesanan ini dikembalikan ke saldo kamu.", "Refund", "Pesanan produk", "ok");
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

export function buildTransactionEmail(event: TxEvent, p: TxPayload, opts: { name?: string | null; detailUrl?: string } = {}): { subject: string; text: string; html: string } | null {
  const spec = txSpec(event, p);
  if (!spec) return null;
  const admin = isAdminEvent(event);
  const name = clean(opts.name, 40) || (admin ? "Admin" : "Pelanggan");
  const product = clean(p.product || p.description) || "-";
  const when = formatWibTime(p.at ? new Date(p.at) : new Date());
  const rows: [string, string][] = [
    ["Jenis transaksi", spec.kind],
    ["Nomor referensi", clean(p.ref, 60) || "-"],
    ["Produk / keterangan", product + (p.variant ? ` (${clean(p.variant, 60)})` : "") + (p.qty && Number(p.qty) > 1 ? ` × ${Number(p.qty)}` : "")],
    ["Nominal", formatRupiah(p.amount)],
    ["Status", spec.status],
    ["Tanggal", when],
    ["Metode pembayaran", clean(p.method, 40) || "-"],
  ];
  if (p.store) rows.push(["Toko", clean(p.store, 60)]);
  if (admin && p.username) rows.push(["Pengguna", clean(p.username, 40)]);
  if (p.reason && /deposit_(rejected|cancelled|expired)|admin_deposit_closed/.test(event)) rows.push(["Alasan", clean(p.reason, 200)]);

  const help = `Butuh bantuan? Hubungi WhatsApp ${SUPPORT_WA}.`;
  const text = [
    `Halo, ${name}!`, "", spec.heading.toUpperCase(), spec.intro, "",
    ...rows.map(([k, v]) => `${k}: ${v}`), "",
    opts.detailUrl ? `Lihat detail: ${opts.detailUrl}` : "", help, "",
    "AGUNG ADI STORE", TX_TAGLINE,
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");

  const tone = { ok: ["#ecfdf5", "#047857"], wait: ["#fff7e6", "#92580a"], bad: ["#fef2f2", "#b91c1c"] }[spec.tone];
  const tr = rows.map(([k, v]) => `<tr><td style="padding:8px 0;font-size:13px;color:#7a7391;vertical-align:top;width:42%">${esc(k)}</td><td style="padding:8px 0;font-size:13px;font-weight:700;color:#1f1b2e;word-break:break-word">${esc(v)}</td></tr>`).join("");
  const button = opts.detailUrl ? `<p style="margin:0 0 18px;text-align:center"><a href="${esc(opts.detailUrl)}" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;font-weight:800;padding:12px 26px;border-radius:12px">Lihat Detail</a></p>` : "";
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(spec.subject)}</title></head>
<body style="margin:0;padding:0;background:#f3effb;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#1f1b2e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3effb"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e4dbf6">
<tr><td style="background:#5b21b6;background-image:linear-gradient(135deg,#4c1d95,#7c3aed 55%,#c026d3);padding:26px 24px;text-align:center">
<p style="margin:0;font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff">💜 AGUNG ADI STORE</p>
<p style="margin:6px 0 0;font-size:13px;color:#eadcff">${esc(TX_TAGLINE)}</p></td></tr>
<tr><td style="padding:24px 24px 8px">
<p style="margin:0 0 6px;font-size:14px;color:#4a4560">Halo, <b>${esc(name)}</b>!</p>
<p style="margin:0 0 8px;font-size:19px;font-weight:800;color:#1f1b2e">${esc(spec.heading)}</p>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a4560">${esc(spec.intro)}</p>
<p style="margin:0 0 16px"><span style="display:inline-block;background:${tone[0]};color:${tone[1]};font-weight:800;font-size:13px;padding:7px 14px;border-radius:999px">${esc(spec.status)}</span></p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf8ff;border:1px solid #ece4fb;border-radius:14px;margin:0 0 18px"><tr><td style="padding:8px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tr}</table></td></tr></table>
${button}
<p style="margin:0 0 14px;font-size:12px;line-height:1.6;color:#7a7391">${esc(help)}</p>
</td></tr>
<tr><td style="padding:16px 24px 24px;text-align:center;border-top:1px solid #f0eaf9">
<p style="margin:0;font-weight:800;color:#5b21b6">💜 AGUNG ADI STORE</p>
<p style="margin:10px 0 0;font-size:11px;color:#a39cb8">Email ini dikirim otomatis. Mohon tidak membalas email ini.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: spec.subject, text, html };
}
