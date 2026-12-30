import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ScrollText } from "lucide-react";
import { TERMS_EFFECTIVE, TERMS_VERSION } from "@/lib/terms";

type Section = { id: string; title: string; paragraphs?: string[]; list?: string[]; after?: string[]; list2Title?: string; list2?: string[] };

const SECTIONS: Section[] = [
  {
    id: "umum", title: "A. Ketentuan Umum",
    paragraphs: [
      "Dengan menggunakan layanan AGUNG ADI STORE, pengguna dianggap telah membaca dan menyetujui aturan penggunaan platform.",
      "Pengguna wajib menggunakan layanan secara jujur, bertanggung jawab, dan tidak merugikan pengguna lain.",
    ],
  },
  {
    id: "kecurangan", title: "B. Larangan Kecurangan", paragraphs: ["Dilarang:"],
    list: [
      "Melakukan penipuan.", "Memanipulasi saldo atau transaksi.", "Mengeksploitasi bug.",
      "Menggunakan bot atau script ilegal untuk mendapatkan keuntungan.", "Menggunakan akun orang lain tanpa izin.",
      "Memalsukan bukti pembayaran.", "Melakukan penyalahgunaan voucher atau reward.", "Merugikan pengguna, admin, maupun seller.",
    ],
  },
  {
    id: "anon-chat", title: "C. Aturan Anon Chat",
    paragraphs: [
      "Dilarang membagikan nomor HP pribadi, informasi kontak, atau data pribadi pengguna lain melalui Anon Chat tanpa izin.",
      "Pengecualian hanya untuk komunikasi resmi dengan admin atau komunikasi transaksi seller yang memang diizinkan dan diperlukan melalui saluran resmi platform.",
      "Dilarang:",
    ],
    list: ["Pelecehan.", "Ancaman.", "Spam.", "Penipuan.", "Penyebaran data pribadi.", "Pemaksaan pertukaran kontak.", "Perilaku yang membahayakan pengguna lain."],
  },
  {
    id: "seller", title: "D. Aturan Seller dan Produk",
    paragraphs: [
      "Seller wajib menyediakan produk sesuai deskripsi.",
      "Dilarang menjual produk ilegal, menipu pembeli, memanipulasi pesanan, atau menggunakan platform untuk aktivitas yang merugikan.",
      "Admin berhak memeriksa laporan dan transaksi yang mencurigakan.",
    ],
  },
  {
    id: "sanksi", title: "E. Pelanggaran dan Sanksi", paragraphs: ["Jika ditemukan pelanggaran, admin dapat melakukan:"],
    list: [
      "Peringatan.", "Pembatasan fitur.", "Penangguhan akun.", "Pembatalan akses layanan.", "Pencabutan status seller atau hak khusus.",
      "Banned sementara atau permanen sesuai tingkat pelanggaran.",
    ],
    after: ["Keputusan didasarkan pada bukti dan dicatat dalam sistem admin."],
  },
  {
    id: "pemeriksaan", title: "F. Pemeriksaan Admin",
    paragraphs: [
      "Admin berhak meninjau laporan pelanggaran, memeriksa transaksi terkait, dan melakukan tindakan sesuai kebijakan platform.",
      "Pengguna yang merasa suatu tindakan keliru dapat mengajukan banding melalui Live Chat / tiket bantuan di aplikasi atau WhatsApp resmi 085769302532. Banding diperiksa admin berdasarkan bukti yang tercatat.",
    ],
  },
  {
    id: "keamanan", title: "G. Keamanan Akun", paragraphs: ["Pengguna bertanggung jawab menjaga:"],
    list: ["Password.", "PIN.", "OTP.", "Recovery Code.", "Google Authenticator.", "Perangkat login."],
    after: ["Jangan memberikan informasi keamanan kepada orang lain, termasuk pihak yang mengaku sebagai admin."],
  },
];

export default function Terms() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Syarat dan Ketentuan – Agung Adi Store";
    return () => { document.title = prev; };
  }, []);

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground">
      <article className="mx-auto w-full max-w-2xl">
        <Link to="/saldo" className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-primary hover:bg-primary/10">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Kembali
        </Link>

        <header className="mt-3 overflow-hidden rounded-[24px] border border-primary/20 bg-gradient-to-br from-primary/15 via-card to-accent/10 p-5 shadow-xl shadow-primary/5">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground"><ScrollText className="h-6 w-6" aria-hidden /></span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Agung Adi Store</p>
              <h1 className="text-xl font-extrabold leading-tight">Syarat dan Ketentuan</h1>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-2xl border border-border bg-card/80 p-2.5"><dt className="text-muted-foreground">Versi</dt><dd className="font-bold">{TERMS_VERSION}</dd></div>
            <div className="rounded-2xl border border-border bg-card/80 p-2.5"><dt className="text-muted-foreground">Berlaku sejak</dt><dd className="font-bold">{TERMS_EFFECTIVE}</dd></div>
          </dl>
        </header>

        <nav aria-label="Daftar isi" className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">{s.title.split(". ")[1]}</a>
          ))}
        </nav>

        <div className="mt-4 space-y-3">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-4 rounded-[20px] border border-border bg-card p-4 shadow-sm">
              <h2 id={`${s.id}-title`} className="text-base font-extrabold text-foreground">{s.title}</h2>
              {s.paragraphs?.map((p) => <p key={p} className="mt-2 text-sm leading-relaxed text-muted-foreground">{p}</p>)}
              {s.list && (
                <ul className="mt-2 space-y-1.5 text-sm text-foreground">
                  {s.list.map((li) => <li key={li} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />{li}</li>)}
                </ul>
              )}
              {s.after?.map((p) => <p key={p} className="mt-2 text-sm leading-relaxed text-muted-foreground">{p}</p>)}
            </section>
          ))}
        </div>

        <footer className="mt-5 pb-6 text-center text-xs text-muted-foreground">
          <p className="font-bold text-foreground">💜 AGUNG ADI STORE</p>
          <p>Terpercaya • Aman • Mudah</p>
          <p className="mt-1">Syarat dan Ketentuan versi {TERMS_VERSION}, berlaku sejak {TERMS_EFFECTIVE}.</p>
        </footer>
      </article>
    </main>
  );
}
