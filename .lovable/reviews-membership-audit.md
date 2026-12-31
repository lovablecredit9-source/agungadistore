# Pemeriksaan aturan Membership

Aturan: manfaat mengikuti tier tertinggi akun saldo, tidak berlipat setelah upgrade/pergantian HP; pembayaran/gift memakai PIN pembeli dan harga server. Transaksi pelanggan lama tidak diubah.

| Tempat | Bukti yang dibaca/dijalankan | Hasil |
|---|---|---|
| Membership toko | StorePremiumTab → ThreeTierMembership, katalog server | Tiga kartu, durasi, harga, konfirmasi/gift, klaim, voucher, riwayat; browser desktop/360 px lulus |
| Beranda/Saldo | MembershipHomeSection, StorePremiumHomeCard, DualMembershipCards, useStorePremium | Identitas tier dari server; Gem/Streak terpisah; dibaca, belum sesi saldo diuji visual semua |
| Admin | AdminStorePremiumTab, AdminMembershipUltimatePanel, AdminShell | Paket + pengaturan semua tier; laporan aggregate server; layar desktop diuji |
| PIN/Storage | BalanceAuth, visitor-id, pin client, MusicStoragePurchase, PlaylistTab, manage-pin, upgrade-storage, shared PIN, verify_account_pin, purchase_music_storage | Canonical account, PIN sama HP kedua; transaksi main/game/gabungan diuji; tanda debit baru negatif dan nomor receipt sama ledger |
| Pembelian/gift | purchase-store-premium, store_membership_purchase | Harga, saldo, subscription, transaksi atomik, PIN sebelum RPC, idempotency; semua 9 paket dan gift ketiga tier diuji |
| Hadiah lain | MemberExtraGift, store_member_send_gift | Kredit/Gems/Voucher/Storage/tiket Lucky Draw yang benar-benar dimiliki ditransfer; semua jenis diuji |
| Klaim | store_membership_claim, wrapper legacy | Satu periode lintas tier + legacy claims; harian dasar/Ultimate, weekly, monthly, vouchers, box diuji |
| Checkout produk | purchase-with-balance, plusProductCut, Index | Potongan terbesar, cap, produk pilihan, voucher lebih kecil tidak habis; produk uji 100k→88k lulus |
| Flash Sale | flashAccessible, flashEarlyMinutes, purchase-with-balance, trg_flash_premium_notify | 30/60/120; kode + tes murni diperiksa, belum Flash Sale nyata karena broadcast member asli |
| Dukungan | trg_ticket_premium_priority, AdminDashboard, PremiumBadgeAsync, AdminLiveSupportPanel | Level 3/2/1, urutan tiket & chat; dibaca, tidak membuat tiket uji nyata |
| Email | transaction-mail, transaction-mail templates, outbox triggers, expiry tick | Antrean setelah commit, label tiga tier; Gmail tersambung; 19 admin_purchase status sent. Email customer skipped karena akun uji tanpa alamat |
| AI toko | store-ai-chat/index.ts + agent.ts | Membaca get_store_premium_info; mengikuti perbaikan highest-tier RPC; tidak mengubah model/call |
| Membership Gem/Streak | purchase-membership, membership-extras, AdminMembershipTab | Sistem terpisah, tidak diubah |

## Batas yang belum selesai
- Diskon khusus tiket event, kuota diskon tiket, voucher Flash Sale khusus tier dan promo hanya +/++ belum dibuat; tidak diiklankan aktif.
- Bonus tiket gratis bulanan, gift kosmetik, hadiah digital arbitrer dan gift Gift Box belum dibuat. Gift tiket milik akun tersedia.
- Tampilan profil eksklusif selain badge/kartu belum dibuat.
- Laporan total potongan produk langsung belum punya ledger terpisah; laporan hanya menyebut total nominal voucher terpakai (bukan seluruh potongan produk).
- Gmail customer Inbox/Spam, email upgrade/perpanjangan berbeda template dan bonus storage sementara belum diuji kirim ke penerima nyata.
- Perpanjangan mempertahankan tier lain independen; belum konversi nilai prorata tier rendah.
- Tidak mengubah model penalaran ke nama model dalam lampiran; lingkungan agent tidak menyediakan pilihan tersebut.

## Hasil terakhir
- 479 tes Vitest lulus, 0 gagal.
- 102 pemeriksaan server lulus (78 + 12 + 9 + 3); tambahan 3 pemeriksaan IN berhasil di percobaan yang dihentikan karena cooldown 5 detik, tidak dihitung dua kali.
- Browser: kartu/harga, gift username + quote, 360 px tanpa keluar layar, admin pengaturan server lulus.
- Typecheck platform: build OK.
- Data pelanggan lama tidak diubah. Dompet, produk, bonus dan transaksi uji dibersihkan setelah pemeriksaan.
