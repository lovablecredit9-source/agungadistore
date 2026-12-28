import { ArrowUpRight, BadgeCheck, Crown, Send, Users, Megaphone } from "lucide-react";
import { TG_BOT_URL, TG_BOT_USERNAME, TG_CHANNEL_URL, TG_COMMAND_GROUPS, TG_FEATURES, TG_GROUP_URL, TG_STEPS } from "@/lib/telegramBot";

const linkProps = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Etalase bot Telegram resmi: kartu bot, fitur, langkah Force Join, daftar perintah, dan tautan komunitas. */
export default function TelegramBotShowcase() {
  return (
    <section aria-label="Bot Telegram Agung Adi Store" className="space-y-4">
      <div className="relative overflow-hidden rounded-[28px] border border-amber-300/30 bg-gradient-to-br from-[#0a0a0f] via-[#14110a] to-[#241a05] p-5 text-white shadow-[0_20px_60px_-20px_rgba(245,158,11,0.5)]">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-amber-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-black shadow-lg">
            <Crown className="h-8 w-8" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-200/90">Official Telegram</p>
            <h2 className="flex items-center gap-1.5 font-orbitron text-xl font-black leading-tight text-white">
              AGUNG ADI STORE <BadgeCheck className="h-5 w-5 shrink-0 text-sky-400" aria-label="Terverifikasi" />
            </h2>
            <p className="mt-0.5 truncate text-[12px] text-amber-100/80">@{TG_BOT_USERNAME} · Quality • Trust • Exclusive</p>
          </div>
        </div>
        <p className="relative mt-3 text-[12.5px] leading-relaxed text-white/80">
          Belanja, cek saldo, tiket, dan notifikasi resmi langsung dari Telegram. Satu bot untuk semua layanan Agung Adi Store.
        </p>
        <div className="relative mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <a href={TG_BOT_URL} {...linkProps} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-3 text-sm font-black text-black active:scale-95">
            <Send className="h-4 w-4" /> Buka Bot <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a href={TG_CHANNEL_URL} {...linkProps} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-sm font-bold active:scale-95">
            <Megaphone className="h-4 w-4 text-amber-300" /> Official Channel
          </a>
          <a href={TG_GROUP_URL} {...linkProps} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-sm font-bold active:scale-95">
            <Users className="h-4 w-4 text-amber-300" /> Official Group
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {TG_FEATURES.map((f) => (
          <div key={f.title} className="rounded-2xl border border-border bg-card p-3">
            <div className="text-2xl leading-none">{f.emoji}</div>
            <p className="mt-1.5 text-[13px] font-bold text-foreground">{f.title}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
        <p className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-300">💎 Cara mendapat akses (Force Join)</p>
        <ol className="mt-2 space-y-1.5">
          {TG_STEPS.map((step, i) => (
            <li key={step} className="flex items-start gap-2.5 text-[12.5px] text-foreground">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-400 text-[11px] font-black text-black">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-2.5">
        <p className="px-1 text-xs font-black uppercase tracking-wider text-muted-foreground">Daftar perintah</p>
        {TG_COMMAND_GROUPS.map((g) => (
          <div key={g.title} className="rounded-2xl border border-border bg-card p-3">
            <p className="mb-1.5 text-[12px] font-bold text-foreground">{g.emoji} {g.title}</p>
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {g.items.map((c) => (
                <li key={c.cmd} className="flex items-baseline gap-2 text-[12px]">
                  <code className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary">{c.cmd}</code>
                  <span className="text-muted-foreground">{c.desc}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
