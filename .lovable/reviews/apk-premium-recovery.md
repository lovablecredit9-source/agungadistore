# Pemeriksaan APK Premium — 1 Desember 2026

## Aturan hasil

Hasil harus berasal dari respons nyata. Konversi tidak boleh dicatat berhasil bila tautan media tidak dapat dimuat di browser. Kegagalan pembayaran provider bukan kekurangan saldo pengguna. Fitur dan transaksi lama tidak dihapus atau diubah.

## Tempat yang diperiksa

| Tempat | Pemeriksaan dan hasil |
| --- | --- |
| Dokumentasi `/endpoint`, generator, penggabung katalog | Dokumentasi nyata berisi 440 endpoint. 21 fitur baru ditambahkan, tiga endpoint baru dikecualikan dengan alasan; tidak ada ID fitur lama dihapus. 36 metode lama berbeda dari dokumentasi dan disesuaikan. Status maintenance kini juga diterapkan ke fitur asal plugin. Fitur yang hilang dari dokumentasi tetap memiliki ID dan alasan tidak tersedia. |
| YouTube Downloader: Search / MP3 / MP4 | Kode dibaca dan alur browser diuji dengan akun uji. Mesin MP3 awal memakai Play yang terbukti berjalan; pilihan mesin lain tetap tersedia secara manual, bukan retry tersembunyi. URL hasil pencarian otomatis terisi. MP4 kini dikenali sebagai video walaupun alamatnya tanpa ekstensi. |
| Daftar fitur umum → form → hasil | Memakai FeatureRunner dan ResultView yang sama. Pemeriksaan media YouTube yang bisa dibatalkan berlaku di sini juga. Respons HTML dan kegagalan API tidak dianggap hasil sukses. Pemutar umum menampilkan pesan bila media gagal dimuat. Video menghentikan audio YouTube global. |
| Panel admin → Uji live | Kode dibaca: memakai FeatureRunner dan `admin_run`, lalu logika provider yang sama. Mendapat pemeriksaan media dan pesan kesalahan yang sama; pengujian UI admin dengan sesi admin tidak dilakukan. Pengaturan admin tidak diubah. |
| Cek XL/Axis dan Tri | Form, parser/tampilan hasil, validasi server dan tes dibaca/dijalankan. Nomor 08/+62 dinormalisasi ke 62. Masukan tidak valid ditolak. Catatan nyata XL menunjukkan HTTP 400 berisi upstream 402; kini dijelaskan sebagai kendala pembayaran layanan provider. Tidak melakukan pencarian nomor pihak ketiga tambahan. Hasil Tri nyata belum diuji menggunakan nomor milik penguji. |
| Backend `run` / `admin_run` | Kode dibaca dan panggilan akun uji dijalankan. Memakai katalog, validasi, normalisasi dan klasifikasi error yang sama. HTTP 404 diberi penjelasan tersendiri, HTTP 402 upstream tidak disamakan dengan saldo akun. Data kualitas mengikuti respons provider, bukan resolusi yang diminta. |
| Rotasi kunci dan pencatatan penggunaan | Kode loop, klasifikasi dan fungsi database `apk_premium_pick_key` / `apk_premium_key_result` dalam migrasi dibaca. Tes rotasi lulus. Tidak mengubah aturan retry; tidak merotasi kunci atas kegagalan fitur 500 atau upstream 402 yang dibungkus 400. Tidak mengubah kredensial atau konfigurasi. |
| Riwayat dan Media Saya | Tampilan, hook, API riwayat dan definisi tabel dibaca; tes sanitasi dan penyimpanan lulus. Riwayat akun uji dibuka kembali setelah muat ulang. Konversi MP4 yang tautannya ditolak tersimpan Gagal, tanpa tombol Putar/Unduh dan tidak masuk hitungan MP4 berhasil. Tidak mengoreksi catatan pengguna lama. |
| Pemutar internal / mini-player pada tab lain | Kode store dan kedua tampilan dibaca. MP3 berjalan nyata di desktop dan ponsel. Saat pindah ke Beranda, waktu audio maju dari sekitar 4,5 ke 6,9 detik. Pesan tautan kedaluwarsa tetap tersedia pada pemutar. |
| Impor riwayat lokal dan pekerjaan otomatis | Kode impor lokal dibaca: tetap satu kali per akun, tidak menghapus salinan lokal. Penelusuran pemanggilan fitur tidak menemukan pekerjaan otomatis lain yang menjalankan konversi APK Premium. Tidak menambahkan migrasi atau pekerjaan terjadwal. |

## Bukti pengujian

- 36 berkas tes, **317 tes lulus**; pemeriksaan otomatis aplikasi terakhir mencatat `build OK`.
- Uji akun terpisah, bukan akun pribadi pemilik: login resmi, pencarian, pengisian URL otomatis, MP3, perpindahan tab dan riwayat.
- Ponsel 360 × 800: MP3 berstatus playing dengan waktu maju; tidak ada kesalahan JavaScript atau luapan horizontal pada pemeriksaan tersebut.
- Lima endpoint baru memberi respons nyata berhasil: `ai.remotion-prompt`, `search.sound-effect`, `maker.nasa-name`, `maker.welcome-v1`, `tools.luac`.
- Tidak mengklaim seluruh 376 fitur telah diuji langsung satu per satu; tes katalog mencakup dokumentasi, metode, pemetaan dan validasi, bukan jaminan semua layanan provider sehat.

## Yang belum pulih

- **MP4:** `ytmp4`, `ytmp4v2` dan `ytmp4is` memberi tautan CDN yang membalas 403 pada pengujian. `cnvmp3` gagal 500 dengan upstream 403; `ssyoutube-ytdl` gagal dengan resolution not found. Tidak melewati pembatasan CDN. Aplikasi kini memeriksa media sebelum menyebut konversi berhasil.
- **XL:** penolakan pembayaran upstream 402 pada catatan penggunaan provider. Perlu provider memulihkan layanan tersebut; saldo pengguna tidak ditagih.

Cloud/auth/database merespons normal ketika diperiksa. Tidak ada perubahan pada `use-mobile.tsx`.