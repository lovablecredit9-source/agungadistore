// Aturan voucher di layar pembelian: voucher yang ditolak tidak boleh menggagalkan pembelian,
// dan alasan penolakan dari server ditampilkan apa adanya supaya pembeli tahu harus berbuat apa.

/** Kode yang ikut dikirim saat membayar: hanya voucher yang sudah diterima server. */
export function appliedVoucherCode(applied: { code: string } | null | undefined): string {
  return applied?.code?.trim() || "";
}

/** Voucher yang ikut dikirim bila server tidak menolaknya di perhitungan harga terakhir. */
export function payableVoucher(applied: string | null | undefined, quoteVoucherError: unknown): string | null {
  const code = (applied || "").trim();
  return code && !quoteVoucherError ? code : null;
}

/** Alasan penolakan voucher untuk pembeli: pesan server bila menyebut voucher/kode, selain itu pesan umum. */
export function voucherRejectReason(serverMessage: string | null | undefined): string {
  const msg = String(serverMessage || "").trim();
  if (/expired/i.test(msg)) return "Voucher sudah kedaluwarsa";
  if (/voucher|kode/i.test(msg)) return msg.replace(/\.$/, "");
  return "Gagal memeriksa voucher. Coba lagi.";
}
