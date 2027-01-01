# Seller Center roadmap
## UI V6 + PIN bersama + Storage berdurasi (1 Jan 2027)
- [x] Satu layar PIN pembayaran untuk semua pembelian saldo (32 layar pembelian); rincian produk, diskon, sumber dan saldo sebelum/sesudah; Lupa PIN; tombol tidak bertumpuk di layar 360x374. Diuji di layar: Storage, Paket Plus, Kredit Game.
- [x] Storage Musik 10 GB dan 100 GB dengan durasi 30/60/90/180/365 hari; masa aktif dihitung server dari durasi paket; admin bisa atur durasi, harga, urutan, badge. 10 paket diuji beli ke server dengan akun uji (Saldo Utama, Saldo IN, Otomatis, PIN salah, permintaan ganda, kedaluwarsa).
- [x] Beranda dan Saldo disusun ulang: satu kartu saldo, satu kartu membership, kartu Music Storage dari database, tab Aktivitas/Analitik/Voucher.
- [ ] Belum diuji di layar dengan pembayaran sungguhan: Gems, Koin Streak, Streak Freeze, Auto-Klaim, Membership Streak, Lucky Wheel, Lucky Royale (akses shop, Jam Hoki, Nyawa Premium), Roda Diskon, Anon Chat (beli dan gift), Bot WA, slot WA, Sewa Bot, slot akun, Premium Quest, Season Pass, Confess (kirim, Confess 15, Reveal), checkout toko penjual, Fire Pass, Server Luck, Membership toko. Kodenya sudah memakai layar PIN bersama dan lulus tes otomatis.
- [ ] Bot WA dan bot Telegram tetap meminta PIN lewat chat (bukan layar web).
- [ ] Paket Bundel yang berisi storage masih 30 hari tetap (aturan bundel, tidak diubah); hadiah storage dari Streak Shop juga 30 hari.
- [ ] Kuota storage lama yang tersimpan di HP (langganan lama sebelum pindah ke database) masih ikut dihitung di pemutar musik.
## Membership V5 (31 Des 2026)
- [x] Checkout baru (durasi, jumlah −/+, voucher opsional, BELI SEKARANG, ringkasan, PIN); harga dan masa aktif dari server. Diuji di layar ponsel dan ke server dengan akun uji.
- [x] Diskon top-up Gems dan Koin Streak 25%/50% tampil di daftar paket dan modal, dipotong server, dicatat (harga awal, tier, persen, potongan, dibayar); bot Telegram ikut memakai diskon tier. Permintaan ganda tidak memotong dua kali.
- [x] Bonus deposit 10/10/30/50% tanpa batas; diuji Rp200.000, Rp500.000, Rp1.000.000 (simulasi dibatalkan), persetujuan kedua ditolak, deposit ditolak tanpa bonus.
- [x] Upgrade/downgrade dengan peringatan + persetujuan; tier lama dihentikan hanya setelah pembayaran berhasil; perpanjangan menambah durasi; gift tidak menghentikan tier penerima.
- [x] Hak membership terbaca tanpa login ulang (tier dari akun saldo); pesan kesalahan asli + Coba lagi.
- [x] Warna tier oranye/merah/hijau berapi di kartu, Beranda, Saldo, profil; label prioritas berwarna; tema khusus member dengan gembok dan tersimpan di akun; tiket dan chat admin per akun.
- [ ] Menunggu jawaban owner: nasib sisa masa aktif saat ganti tier (sementara: hangus setelah bayar) dan warna tema mana yang dikunci (sementara: semua selain Terang/Gelap/Perangkat).
- [ ] Belum diuji di layar: panel admin (label prioritas dan chat produk), chat produk setelah ganti akun, bot Telegram dengan diskon tier, menu tema di desktop, tombol Aktifkan/Nonaktifkan Efek (diuji ke server saja).
- [ ] Belum dikerjakan: tema chat premium khusus member, diskon tier di jawaban AI toko, bonus 10% top-up manual admin tetap 10% untuk semua tier, satu akun lama (Adimuy) yang ID-nya sama dengan ID perangkat sehingga halaman yang mengirim ID perangkat tidak mengenali akun yang sedang login.
## Voucher di semua pembelian (31 Des 2026)
- [x] Membership: voucher milik akun diterima, alasan penolakan jelas, bisa lanjut tanpa voucher; harga "Periksa harga" = harga yang dipotong (termasuk saat event). Diuji ke server dan di layar ponsel dengan akun uji.
- [x] Produk toko dan Sewa Bot: kode yang ditolak atau belum diterapkan tidak lagi ikut dibayar; alasan penolakan dari server ditampilkan.
- [x] Sudah benar dan diuji ke server: Kredit Game, Paket Streak, Storage Musik, Bundel, Gems, Koin Streak, Streak Freeze, Membership Streak, Confess (harga).
- [ ] Checkout toko penjual: kode yang diketik tetap diperiksa saat bayar (kode penjual bisa bersifat pribadi); bila ditolak pembeli harus menghapus kodenya sendiri.
- [ ] Belum diuji bayar sampai selesai: produk toko (semua stok 0), Server Luck, Fire Pass, Lucky Draw, Anon Chat Premium, Power Pack, Bot WA, slot WA, Lucky Royale dengan voucher.
- [x] Voucher untuk Membership: voucher milik akun sendiri (owner tidak mengubah pilihan ini).
## Membership V4 + New Year Sale 2027 (31 Des 2026)
- [x] Harga Membership 30/90/180 hari; bonus harian & bulanan otomatis dengan catatan anti-ganda; Fire Pass, Anon Chat, Storage 5/20 GB, tiket Lucky Draw, kupon Server Luck x8, Streak Protector, Skip Quest mingguan; bonus deposit 30/50% dengan batas; diskon top-up 25/50%; efek nama; Riwayat Eksklusif; Bonus Storage.
- [x] Event 3 hari WIB 99/50/20% dengan batas potongan admin; voucher Rp2.000, Storage 20 GB, Membership+ gratis 10 akun pertama; halaman Event; pantauan admin. Diuji dengan akun uji (uji dibatalkan, tanpa data tersisa).
- [ ] Diskon umum Membership 10/30% baru berlaku di: Server Luck, tiket Lucky Draw, Fire Pass, Kredit Game, dan produk toko pilihan admin. Belum: Storage Musik, Anon Chat Premium, Season/Streak Pass, Premium Quest, Power Pack, game untung-untungan, toko koin/gem, sewa bot.
- [ ] Batas potongan event belum berlaku pada harga yang dihitung di database untuk Storage Musik, Kredit Game, paket Streak, Confess, Booster Poin, Streak Freeze; batas jumlah transaksi per akun hanya berlaku di jalur yang mengenali akun (Gems, Koin Streak, Server Luck, Lucky Draw, Fire Pass, Kredit Game).
- [ ] Skip Quest baru untuk quest mingguan; Streak Protector diberikan sebagai item (tanpa riwayat pemakaian khusus); pratinjau bonus deposit di layar deposit masih menampilkan 10%; label diskon di Lucky Draw/Server Luck menyebut "event" walau berasal dari Membership.
- [ ] Belum diuji dengan akun asli: klaim hadiah pada 1 Jan (diuji lewat simulasi tanggal), email bonus sampai ke kotak masuk, tombol Skip Quest & kupon di layar, panel admin event di browser, pembelian Gems/Koin dengan diskon member lewat PIN.
## Login premium, 2FA opsional, email transaksi (30 Des 2026)
- [x] 2FA opsional di semua jalur (web, kode/barcode, token WA, Google, bot WA, bot Telegram, pemeriksaan saldo); akun yang sudah mengaktifkan 2FA tetap wajib kode. Diuji ke server dengan akun uji.
- [x] Layar login tanpa tombol ganda, lupa sandi sebagai tampilan sendiri, form daftar (konfirmasi sandi, indikator kekuatan, persetujuan), layar kode 2FA di atas navigasi bawah. Diuji di lebar 360.
- [x] Email transaksi otomatis lewat Gmail toko: deposit dibuat/bukti/disetujui/ditolak/dibatalkan/kedaluwarsa, pembelian dengan saldo (termasuk membership), saldo ditambahkan admin, refund, status pesanan toko, dan pemberitahuan admin. Diuji nyata: deposit dibuat, bukti, dibatalkan, pembelian, 4 email admin.
- [ ] Belum diuji nyata: email deposit disetujui/ditolak, saldo ditambahkan, refund, dan status pesanan toko (hanya lewat tes template); layar kode 2FA baru di ponsel.
- [ ] Belum ada: email membership kedaluwarsa/dibatalkan, pembelian yang dibayar gem/koin (bukan saldo), halaman admin untuk melihat antrian email, halaman ResetPassword dengan indikator kekuatan sandi.
- [ ] Email admin dikirim ke semua akun berperan admin (saat ini 2 alamat); owner perlu memastikan itu alamat yang diinginkan.
## Upgrade keamanan (29 Des 2026)
- [x] (diganti 30 Des: 2FA kini opsional) 2FA di semua jalur login (web, kode/barcode, token WA, bot WA, bot Telegram), kode cadangan di-hash & sekali pakai, batas 5 percobaan, ganti perangkat authenticator, sandi min. 8, riwayat aktivitas keamanan, email keamanan via Gmail.
- [x] Email OTP 6 digit (5 menit) saat daftar, tautan reset sandi (30 menit, sekali pakai) dan kode ganti email dikirim lewat Gmail toko; diuji dengan email sungguhan (30 Des 2026).
- [ ] Ganti email dengan kode Gmail belum diuji dengan akun yang sudah lolos 2FA; email pemberitahuan "sandi diubah" setelah reset belum diuji pada akun yang punya dompet.
- [x] Bukti pengiriman email (30 Des 2026): semua email akun lewat satu jalur yang mencatat nomor pesan Gmail dan mendeteksi penolakan; OTP, reset sandi dan pemberitahuan 2FA terbukti sampai ke kotak masuk di luar Gmail toko.
- [ ] Belum bisa dibuktikan dari sini: email masuk ke Inbox (bukan Spam) pada Gmail milik pengguna; owner perlu mencoba ulang dengan jayenkoy@gmail.com / bananacat292@gmail.com dan melihat folder Spam.
- [ ] Akun login uji wmsuaxsf@guerrillamailblock.com masih ada di daftar pengguna (dompetnya sudah dihapus).
- [ ] Tiga akun login uji (cmelodi659+aasuji1/2/3@gmail.com) masih ada di daftar pengguna; owner bisa menghapusnya.
- [ ] Fungsi saldo lama yang masih mengenali akun dari ID perangkat (belum lewat pemeriksaan identitas bersama) belum memeriksa 2FA per permintaan; perlu dipindah bertahap.
- [ ] Belum diuji dengan akun asli: login Google + 2FA, reset sandi lewat email, bot WA/Telegram dengan kode 2FA.
## Update 3.5 + Event Tahun Baru 2027 (28 Des 2026)
- [x] Diskon 50% otomatis 1 Jan 2027 00:00 WIB selama 1 hari, dihitung server (database + 23 fungsi), kecuali produk admin/seller.
- [x] Beranda hitung mundur + banner aktif, pita diskon, tab admin Event Tahun Baru, jam WIB admin, Update v3.5, Pusat Bantuan v3.5 + cari, halaman Bot Telegram.
- [ ] Menunggu jawaban owner: apakah game untung-untungan lain & toko koin/gem ikut diskon (saat ini tidak).
- [ ] Label harga di beberapa layar (Fire Pass, Season Pass, Anon Premium, slot, Server Luck, Power Pack) masih harga normal saat event; potongan tetap terjadi di server.
## Lirik premium (28 Des 2026)
- [x] Warna berjalan mengikuti audio di kartu, pemutar penuh, layar penuh, dan panel Lirik Hub; hapus label perkiraan tanpa mengubah status verifikasi.
- [x] 323 tes lulus: pause/resume, seek, pergantian lagu; browser desktop/ponsel memakai audio uji lokal; TypeScript build OK. Panel Hub diperiksa lewat kode, belum lewat sesi saldo masuk.

- [x] Popup pengumuman Seller dan pilihan sembunyikan tersimpan per akun
- [x] Tahap 1: Dashboard, Quick Action, Produk (promo, kategori, duplikat, arsip, bulk), Stok atomik
- [x] Tahap 2: Pesanan (filter, bulk, export/cetak), Keuangan ledger, Rating + balasan, Performa
- [x] Tahap 3: Voucher seller, Flash Sale, Bundling (lalu aktifkan tombol cepat Voucher/Flash Sale)
- [x] Tahap 4: Auto-reply, jam operasional, analytics funnel, notifikasi, link toko/produk, verifikasi, admin control
- [ ] Buyer 1: Detail produk dan halaman toko publik, wishlist, share, laporan, chat berkonteks produk
- [ ] Buyer 2: Keranjang per toko, quantity aman, checkout, catatan penjual, konfirmasi pembayaran
- [ ] Buyer 3: Pesanan dan detail timeline digital, beli lagi, rating, notifikasi status
- [ ] Buyer 4: Uji transaksi, stok/saldo/voucher, akses lintas akun, realtime chat, HP, dan produksi
- [ ] Keamanan: tabel seller lama masih bisa diubah siapa saja dari browser (identitas berbasis perangkat) — perlu diperketat
- [x] Upgrade marketplace: detail produk/toko dan ulasan terfilter; detail pesanan dengan ID stabil, data seller, dan kronologi
- [ ] Laporan kendala: bukti, percakapan kasus buyer–seller–admin, panel admin dan pengujian ponsel (tampilan ponsel diuji; pengujian laporan dengan akun pembeli asli menunggu akses sesi pembeli)
- [x] Marketplace aturan lengkap: fee 5%+1%, Informasi Pesanan, PIN popup, popup berhasil, batal 1 jam, lapor 1x, grup kendala + batas respon 1 hari, keputusan admin (perbaiki/refund/teruskan/tutup), rating edit 1x/7 hari + foto, realtime sinyal
- [x] Pendaftaran seller profesional (logo/banner/preview/draft) dan UI permintaan ganti nama toko untuk seller & admin (server sudah siap)
- [x] Tahap 5 realtime: pendaftaran seller, ganti nama, dashboard seller, panel admin ikut update otomatis
- [x] Tahap 6 pengujian: PIN, stok, bayar dobel (diperbaiki), batal+refund, rating 1-5/edit 1x, akses akun lain
- [x] Marketplace: centang biru hanya toko terverifikasi di enam lokasi, rating produk, biaya layanan buyer 1% dan fee seller 5%; uji transaksi dan ponsel (toko belum terverifikasi tidak tersedia untuk pengujian layar)

- [x] Tampilan profil toko pembeli disesuaikan dengan referensi: banner, avatar, statistik, rating, produk dan ulasan tanpa mengubah transaksi.
- [x] Banner toko beracuan 1600 × 400 px; tombol Follow memakai tanda + dan jumlah pengikut tampil dari data toko.
- [x] Bot WA Admin Center: role/permission, konfirmasi, audit log, maintenance, health, Fire Pass/Anon/AI/Galau/Confess/Ticket/Order/Broadcast admin
- [ ] Bot WA: uji langsung di WhatsApp (butuh bot versi baru dijalankan oleh pemilik)
- [x] Bot WA Super Bot v12: Fire Pass, Anon Chat, Store AI, Bot Galau, !pesanan, router teks bebas, statistik aman, rate limit, !botmaintenance
- [ ] Super Bot: uji langsung di WhatsApp dengan akun asli (butuh bot v12 dijalankan pemilik; data akun lama belum dipindah)

## Upgrade Premium V6 (bertahap)
- [x] Tahap 1: Navigasi (bottom nav HP, sidebar desktop) + Beranda premium
- [x] Tahap 2: Wallet Center (sembunyikan saldo, transaksi terbaru dengan filter + cari)
- [ ] Tahap 3: Reward Hub (Lucky Royale, Streak, Membership, Voucher)
- [ ] Tahap 4: Support Center (tiket, FAQ, notifikasi)
- [x] Live Ticket: hanya admin ubah status, pesan tidak bisa diedit/dipalsukan, rating & hapus pesan dicek pemilik, chat layar penuh
- [ ] Keamanan: seller_orders bisa diubah/dihapus siapa saja; data tiket & pesan masih bisa dibaca publik (dipakai pembaruan langsung) — perlu dikunci
- [ ] Live Ticket: uji tampilan chat dengan akun saldo asli di HP (butuh login akun saldo)

## Upgrade Besar (Support, Royale, Musik, Beranda)
- [x] Live Support: prioritas, tutup/buka kembali, rating server, status admin dari heartbeat, notifikasi balasan/selesai
- [x] Admin Live Support: ringkasan, filter, ambil tiket, status/prioritas, catatan internal, quick reply kelola
- [x] Lucky Royale Hub /lucky-royale: hero saldo, 8 tab, leaderboard & history dari riwayat spin, My Royale + badge
- [x] Music Home: Featured/Trending/Terbaru/Populer/Rekomendasi/Artist/Upload/Feed realtime, 13 mood, admin ⭐/🔥
- [x] Beranda: pintasan Music, Live Support, My Tickets, Lucky Royale, Games
- [ ] Notifikasi "artist yang diikuti upload": belum ada data follow artist per akun untuk dikirimi

## Full QA & Regression (Okt 2026)
- [x] Tutup celah: saldo/membership/Saldo IN/tiket/booster/voucher Confess bisa dibuat siapa saja; riwayat login bisa dipalsukan & terbaca publik
- [x] Deposit admin atomik (anti saldo basi & dobel); topup/reset/koreksi saldo admin atomik
- [x] Checkout marketplace tanpa voucher gagal di server; request ulang error; tombol Pesan di profil toko selalu gagal; foto profil tidak tersimpan
- [ ] Keamanan lanjutan: `daily_streaks` (koin streak) masih bisa diubah langsung dari browser — perlu dipindah ke fungsi server (banyak layar streak memakainya)
- [ ] Keamanan lanjutan: `seller_products`, `seller_product_variants`, `seller_applications` masih bisa diubah perangkat lain (identitas seller berbasis perangkat)
- [ ] Uji tampilan admin & alur admin di browser dengan sesi admin asli; uji tiap game satu per satu sampai game over
- [x] Admin QA: 38 menu admin dibuka (desktop & HP); deposit approve/reject dari UI; ban/unban; izin simpan admin
- [x] Admin QA fix: 9 fungsi server tanpa cek admin (ban, voucher PQ, quest laga, flash sale streak, Fire Pass grant, PIN invalidate, tes AI, lirik); grant Premium Quest selalu gagal (ID admin hardcode); kode reset password lama tidak batal
- [ ] Admin QA lanjutan: uji CRUD tiap menu satu per satu (buat/ubah/hapus) dan cek hasilnya di sisi pengguna

## Paket Toko + Voucher + Ticket (brief besar 7 Okt)
- [x] Live Ticket: admin terakhir dilihat (heartbeat), info "ditutup oleh Admin" + tanggal, tanpa tombol tutup user
- [x] Centang biru toko: ketuk/hover menjelaskan "Toko ini telah diverifikasi oleh admin."
- [x] Shop Kredit: harga per kredit, label Best Value / Paling Populer
- [ ] Store Management Center seller (header lengkap, statistik, quick action, filter produk)
- [ ] Popup voucher follow dengan countdown + pesan sudah diklaim / kedaluwarsa
- [ ] Countdown masa berlaku di semua voucher
- [ ] Popup konfirmasi voucher + PIN untuk Premium/Membership (Kredit sudah)
- [ ] Desktop ticket: daftar tiket di samping percakapan
- [ ] Analytics toko dari data asli
- [ ] Kunci baca publik tiket/pesan + audit RLS seller/orders
- [ ] Uji E2E dengan akun pembeli/seller/admin asli

## Paket Kredit/Streak/Storage/Bundel (7 Okt)
- [x] Streak & Bundel: transaksi utuh di server (rollback semua), anti klik ganda, saldo & benefit sebelum→sesudah
- [x] Plus Hub: popup konfirmasi → PIN → popup berhasil yang sama untuk Streak, Storage, Bundel
- [x] Perbaikan harga Streak tanpa voucher diterapkan dan diuji
- [x] Data uji dihapus
- [ ] Uji Bundel, Storage (sebelum→sesudah) dan alur lengkap di browser dengan akun saldo asli
- [x] Live Ticket: status aktif/terakhir dilihat user & admin dari server (heartbeat), admin melihat status user
- [ ] Uji presence di browser dengan akun saldo asli + admin login

## Lucky Royale full audit (Okt 2026)
- [x] Pesan error server terbaca di seluruh app (installFunctionErrorUnwrap)
- [x] Voucher spin dibatasi maks 50% (eksploit -90% dihapus); Diamond/Mystery pakai crypto RNG
- [x] Diamond: uji live saldo 59/60, pity 80 & 10, 5 spin paralel, 100 spin (akun QA, dihapus)
- [ ] Simulasi Mega/Tier/Mystery
- [ ] Uji voucher E2E (expired/double-use) dengan akun login
- [ ] Anonymous Chat / Premium Anonymous / Partner Chat audit
- [ ] Redesign tab Lucky Royale; uji login adimuy (butuh izin memakai Gem akun asli)

## Full E2E Audit Transaksi (Okt 2026)
- [x] Riwayat Membership Premium Toko tercatat sebagai uang masuk (+) — diperbaiki di server dan 12 catatan lama dibetulkan tandanya
- [ ] Rekonsiliasi saldo adimuy: saldo Rp14.139.000 tidak punya jejak uang masuk di riwayat (kemungkinan diisi sebelum koreksi admin tercatat) — butuh keputusan pemilik
- [ ] Uji transaksi nyata pakai akun adimuy (deposit, gem, kredit, Lucky Draw, spin, Fire Pass, storage) — menunggu PIN akun adimuy disimpan sebagai rahasia QA
- [ ] Uji Telegram nyata — menunggu akun adimuy disambungkan ke bot Telegram

## Profil Toko + Premium Store Admin + Tes (9 Okt)
- [x] Profil Toko: header baru, bilah tab lengket, Produk Terlaris / Produk Baru / Penurunan Harga (dari data asli)
- [x] Panel admin Premium Store: tab Paket, Manfaat, Pemberian Manual, Anggota Aktif, Riwayat
- [x] Tes otomatis: pembayaran Gem, pencarian admin, membership & etalase toko
- [ ] Lihat panel admin Premium Store di browser dengan sesi admin asli (butuh admin login di preview)
- [x] Pencarian admin dengan sesi admin asli (fungsi server + layar Reset User) dan tampilan Premium Store admin dicek
- [ ] Pembelian Gem sungguhan akun adimuy (butuh PIN dimasukkan pemilik akun di aplikasi; data awal sudah dicatat)

## Streak & Live Chat upgrade (permintaan 9 Okt 2026)
- [x] Admin last seen: heartbeat benar-benar terkirim + retry, teks "Status admin belum tersedia" bila NULL
- [x] Streak Freeze: satu harga server (streak_freeze_price), pilih Saldo Utama/IN/Otomatis, PIN modal premium, idempotent
- [ ] Auto-Klaim: tampilan total masa aktif bertumpuk, preview 10+15=25, riwayat pembelian
- [ ] Sumber saldo + quote server untuk Auto-Klaim, flash sale countdown, voucher diskon streak
- [ ] Reward voucher baru (saldo, storage, streak_days, membership_discount) + riwayat klaim voucher
- [ ] Lucky Bonus server-side idempotent setelah beli Auto-Klaim
- [ ] Reminder expiry 3h/1h/1j via cron + kunci unik per langganan
- [ ] Achievement premium + riwayat, hero Streak premium
- [ ] Navigasi bawah aurora melengkung (wave) per warna tab
- [x] APK PREMIUM: menu, halaman, admin provider JereAPI, katalog dari Jere-MD
- [x] APK PREMIUM: kunci provider tersedia; uji live pencarian, MP3, konversi alternatif dan lima fitur baru (akun uji)

## Pemulihan APK Premium (1 Des 2026)
- [x] Dokumentasi 440 endpoint dicocokkan; 21 fitur ditambahkan, tidak ada ID lama dihapus; 36 perbedaan metode diperbarui.
- [x] Pesan 404/pembayaran provider, pilihan mesin YouTube manual, pembacaan MP4 dan pemeriksaan tautan di browser diperbaiki.
- [x] 317 tes lulus; akun uji: pencarian → URL otomatis → MP3 diputar, musik bertahan ke Beranda, riwayat bertahan setelah muat ulang, ponsel 360px tanpa error aplikasi.
- [ ] MP4 normal kembali: terblokir tautan CDN provider HTTP 403 (tiga mesin memberikan tautan yang ditolak; dua alternatif gagal di provider). Tidak ditandai berhasil di aplikasi.
- [ ] XL normal kembali: terblokir penolakan pembayaran layanan upstream HTTP 402 yang dibungkus HTTP 400; perlu perbaikan layanan oleh provider, bukan isi saldo pengguna.
- [x] Periksa alternatif xl-ku.my.id: halaman dan skrip publik diperiksa; tombol membuka situs ditambahkan tanpa mengirim nomor otomatis atau mengambil kredensial situs.
- [ ] Integrasi API XL-KU langsung dan uji nomor pemilik: menunggu dokumentasi API serta izin integrasi dari pengelola; skrip situs memakai header kredensial internal, bukan kontrak API publik.

## Diskon Tahun Baru — "Ikut semua" (dikerjakan)
- [x] Game untung-untungan & toko koin/gem ikut diskon event (server menghitung, browser hanya menampilkan); 18 fungsi + Booster Poin (SQL) diperbarui dan dideploy.
- [ ] Toko power-up di NeonStreakHub masih memotong koin/gem dari browser (sudah ada sebelumnya); sebaiknya dipindah ke server.
- [ ] Uji beli sungguhan saat event aktif (1 Jan 2027 00:00 WIB) belum dilakukan; yang diuji: semua daftar harga pada 0% dan Booster Poin 20→10 pada 50% (dibatalkan).

## Security & Automation Upgrade V3 (30 Des 2026)
- [x] 2FA opsional: aktif/nonaktif/ganti perangkat dengan kode Gmail (diuji akun uji, server + layar)
- [x] Reset PIN lewat kode Gmail, PIN baru disimpan dengan pengacakan kuat (diuji)
- [x] Ganti sandi: sandi lama + kode Gmail; pilihan WhatsApp menolak jujur saat bot WA mati (diuji)
- [x] Ganti email: kode email lama + baru, masa tunggu 30 hari perangkat baru, batal, penyelesaian (diuji)
- [x] Email "Aktivitas Login Baru" + lokasi perkiraan + riwayat login (web diuji; bot Telegram/WA belum diuji langsung)
- [x] Syarat & Ketentuan: halaman, centang wajib, pencatatan persetujuan
- [x] Email transaksi: Gem, Kredit, hadiah (ringkasan), seller, status akun oleh admin, pengaturan notifikasi
- [ ] Turnstile: kode terpasang dan diuji dengan kunci uji Cloudflare; menunggu Site Key + Secret Key milik pemilik
- [ ] Login GitHub: tidak didukung Lovable Cloud (tidak dikerjakan)
- [ ] Login Google: tombol ada, belum diuji dengan akun Google asli; tambah sandi untuk akun Google belum diuji
- [ ] Uji pembelian sungguhan per fitur (Streak, Fire Pass, Lucky Draw, dll.) dengan akun bersaldo: yang diuji baru catatan Gem/Kredit uji
- [ ] Pemulihan akun bila kehilangan authenticator DAN kode cadangan: belum ada alur khusus (saat ini lewat admin)
- [ ] Bot WhatsApp sedang mati sejak 6 Nov 2026: kode WA tidak terkirim sampai bot dinyalakan

## Audit V4 (30 Des 2026)
- [x] Membership gagal dibeli (`eventPct` di luar jangkauan) dan Mega Bundle Mystery Shop (`addLuckyDrawTicket` hilang): diperbaiki, diuji akun uji
- [x] 7 fitur memotong Saldo tanpa PIN (Fire Pass, Streak Pass, Server Luck, Power Pack, Membership Extras, Flash Sale Streak, Mystery Box/Lelang): PIN wajib + potongan atomik + dialog PIN bersama
- [x] Email pembelian tidak terantre untuk catatan bernominal positif; email deposit ganda; log tindakan admin untuk deposit & koreksi saldo
- [x] Login: Google di bawah form, logo QRIS toko, kartu ungu gelap
- [ ] Menunggu pemilik: Publish (dialog PIN belum ada di situs tayang), hostname pratinjau di Cloudflare Turnstile, konfirmasi logo
- [ ] Belum diuji: login Google sampai selesai, checkout seller, Sewa Bot, APK Premium, slot WA, kirim Confess berbayar, pembelian lewat bot WA/Telegram, semua tombol admin lain
- [ ] Belum dikerjakan: batas percobaan PIN di jalur pembelian, pemeriksaan pemilik pada `manage-pin` create, login GitHub (tidak tersedia)

## Membership+ & perbaikan PIN Storage (31 Des 2026)
- [x] PIN "belum dibuat" di HP kedua: ID perangkat kini diterjemahkan ke akun (PIN, Storage, Bot WA, pembayaran Saldo bersama, status membership); diuji server + layar
- [x] Storage: Saldo Utama, Saldo IN, gabungan, PIN salah, saldo kurang, permintaan ganda, terlihat di HP lain (diuji akun uji)
- [x] Membership+ 30/90/180 hari, perpanjangan, Gift Membership, diskon produk, voucher eksklusif, Gift Box, bonus mingguan/bulanan, tiket prioritas, pengingat masa aktif, email (diuji akun uji)
- [x] Panel admin Membership+: pengaturan, produk yang ikut diskon, pendapatan, hadiah, riwayat klaim, log tindakan (RPC diuji sebagai admin; tampilan panel belum dibuka di browser)
- [ ] Menunggu pemilik: pilih produk yang ikut diskon Membership+ (saat ini 0 produk), Publish
- [ ] Belum diuji langsung: Flash Sale lebih awal 60 menit di server (membuat Flash Sale uji akan mengirim notifikasi ke member asli), voucher storage, pembelian dengan event diskon aktif
- [ ] Belum dibuat: Koin Streak dan item kosmetik sebagai isi Gift Box, promo Flash Sale khusus Membership+ (mode terpisah), tampilan profil khusus selain badge
- [ ] Manfaat Premium Toko yang masih OFF (harga member, diskon Kredit Game, bonus mingguan, hadiah bulanan) sudah ada di server; tinggal dinyalakan admin

## Tiga tier Membership (31 Des 2026)
- [x] Tier ++, konfigurasi server/admin dan harga tanpa mengubah paket lama.
- [x] Pembelian/gift username atomik, entitlement, klaim tunggal, bonus dan storage sementara; diuji akun uji.
- [x] Tiga kartu, perbandingan, voucher/gift/bonus/riwayat, badge, diskon, Flash early dan prioritas tiket; desktop/ponsel diuji.
- [x] 102 pemeriksaan server, 479 tes proyek, 4 tahap browser lulus. Gmail admin terbukti terkirim; customer akun uji tanpa email dilewati.
- [ ] Menunggu katalog/aturan event dari pemilik: diskon tiket event, kuota, voucher Flash Sale khusus tier, bonus tiket gratis dan promo hanya +/++. Tidak diiklankan aktif.
- [ ] Menunggu jenis hadiah yang sah dari pemilik: gift kosmetik/digital khusus dan Gift Box yang bisa dihadiahkan.
- [ ] Belum diuji nyata: Flash Sale early (broadcast akan mengenai member asli), email customer Inbox/Spam, prioritas tiket/chat, kuota ponsel kedua di layar musik.
- [ ] Profil eksklusif selain badge/kartu belum dibuat; laporan potongan produk langsung belum ada ledger khusus.

## Lanjutan 31 Des 2026 (siang)
- [x] Diskon event "Tanpa batas": batas Rp100.000 dihapus di tiga hari New Year Sale.
- [x] Bonus deposit satu aturan: layar deposit/riwayat/panel admin menampilkan bonus Membership; bot Telegram & WhatsApp menyetujui lewat server (diuji dengan akun sementara, dibatalkan).
- [ ] Belum diuji: tombol setujui deposit di bot Telegram/WhatsApp sungguhan; layar deposit dengan akun Membership di browser.
- [ ] Top-up manual admin masih beda persen (panel 10%, bot WA 15%) dan `set_deposit_status` bot hanya mengubah status: menunggu keputusan pemilik.

## Pembayaran Membership gagal di akun uji (31 Des 2026, sore)
- [x] Login admin di ponsel yang sama menimpa sesi akun Saldo sehingga pembelian ditolak: sesi admin dan akun Saldo kini berdampingan (diuji di layar dengan akun admin asli dan akun Purit sampai dialog PIN).
- [x] Server terbukti bisa menjual tiga tier ke akun Purit (simulasi yang dibatalkan) dan pembayaran penuh lulus dengan akun uji sementara.
- [ ] Menunggu pemilik: tulisan error persisnya, untuk memastikan tidak ada penyebab kedua; pembayaran dengan PIN asli akun Purit belum bisa saya uji.

## Emoji premium & tombol berwarna bot Telegram (1 Jan 2027)
- [x] Semua pesan dan tombol bot toko, notifikasi, siaran admin, dan bot sewaan melewati satu aturan emoji premium + warna tombol (diuji: /menu, /saldo, /produk, /help sebagai owner; pesan tes dari panel admin).
- [x] Panel admin Telegram: status Premium, saklar, tambah/hapus pack, atur satu emoji, kirim tes (diuji layar besar dan ponsel).
- [ ] Menunggu pemilik: akun pemilik bot berlangganan Telegram Premium agar emoji animasi dan ikon tombol tampil (Telegram saat ini mengubahnya jadi emoji biasa).
- [ ] Belum diuji: bot sewaan sungguhan (1 bot aktif, butuh pesan dari Telegram asli), siaran ke banyak pengguna, caption foto/dokumen.

