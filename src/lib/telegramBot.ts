// Data tetap untuk halaman Bot Telegram (tautan resmi + daftar perintah). Tidak ada rahasia di sini.
export const TG_BOT_USERNAME = "AGUNGADISTORE_bot";
export const TG_BOT_URL = `https://t.me/${TG_BOT_USERNAME}`;
export const TG_CHANNEL_URL = "https://t.me/agungadistore";
export const TG_GROUP_URL = "https://t.me/+H47AOixBVBY1MGY1";

export interface TgCommand { cmd: string; desc: string }
export interface TgCommandGroup { title: string; emoji: string; items: TgCommand[] }

export const TG_COMMAND_GROUPS: TgCommandGroup[] = [
  { title: "Akun & Keamanan", emoji: "🔐", items: [
    { cmd: "/login", desc: "Masuk ke akun saldo" },
    { cmd: "/daftar", desc: "Buat akun saldo baru" },
    { cmd: "/logout", desc: "Keluar dari akun" },
    { cmd: "/pin", desc: "Buat atau ganti PIN" },
    { cmd: "/gantinama", desc: "Ganti nama pengguna" },
  ] },
  { title: "Belanja & Saldo", emoji: "🛍️", items: [
    { cmd: "/saldo", desc: "Saldo, PIN, riwayat" },
    { cmd: "/belanja", desc: "Menu belanja" },
    { cmd: "/produk", desc: "Daftar produk" },
    { cmd: "/keranjang", desc: "Keranjang belanja" },
    { cmd: "/paket", desc: "Paket aktif milikmu" },
    { cmd: "/voucher", desc: "Tukar kode voucher" },
  ] },
  { title: "Bantuan & Sosial", emoji: "💬", items: [
    { cmd: "/tiket", desc: "Tiket bantuan" },
    { cmd: "/confess", desc: "Kirim confess anonim" },
    { cmd: "/suka", desc: "Produk yang kamu sukai" },
    { cmd: "/info", desc: "Status bot & waktu" },
    { cmd: "/help", desc: "Daftar perintah" },
  ] },
];

export const TG_FEATURES: { emoji: string; title: string; desc: string }[] = [
  { emoji: "🛍️", title: "Belanja Langsung", desc: "Lihat produk, keranjang, paket aktif, dan voucher tanpa buka web." },
  { emoji: "🔔", title: "Notifikasi Real-time", desc: "Deposit, pembelian, streak, tiket, dan flash sale masuk ke Telegram." },
  { emoji: "🔐", title: "Aman dengan PIN", desc: "Aksi saldo tetap memakai PIN 6 digit milikmu." },
  { emoji: "🎆", title: "Promo Event", desc: "Info diskon dan event resmi toko, termasuk Tahun Baru 2027." },
  { emoji: "🧩", title: "Sewa Bot", desc: "Sewa bot Telegram sendiri lewat tab Sewa Bot di web." },
  { emoji: "👑", title: "Komunitas Resmi", desc: "Akses penuh setelah bergabung Channel & Grup resmi." },
];

export const TG_STEPS = [
  "Buka bot dan tekan Start (/start).",
  "Gabung ke Official Channel lalu Official Group.",
  "Tekan Verify Membership — bot mengecek langsung ke Telegram.",
  "Setelah lolos, tekan Enter Main Menu dan mulai belanja.",
];
