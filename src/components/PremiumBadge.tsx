import { Crown, Gem } from "lucide-react";

interface Props {
  size?: "xs" | "sm" | "md";
  className?: string;
  showText?: boolean;
  tier?: "premium" | "plus" | "plusplus";
  /** Efek glow/api tier; pengguna bisa mematikannya. */
  effect?: boolean;
}

export default function PremiumBadge({ size = "sm", className = "", showText = true, tier = "premium", effect = true }: Props) {
  const px = size === "xs" ? "px-1.5 py-0.5 text-[8px]" : size === "md" ? "px-2.5 py-1 text-[11px]" : "px-2 py-0.5 text-[9px]";
  const ic = size === "xs" ? "w-2.5 h-2.5" : size === "md" ? "w-3.5 h-3.5" : "w-3 h-3";
  if (tier === "plusplus") return <span className={`inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-gradient-to-r from-amber-600 via-violet-700 to-amber-700 font-black text-white ${effect ? "member-fire shadow-[0_0_12px_rgba(251,146,60,0.7)]" : ""} ${px} ${className}`} title="Membership++"><span aria-hidden>🔱</span>{effect && <span aria-hidden>🔥</span>}{showText && <span>MEMBERSHIP++</span>}</span>;
  if (tier === "plus") {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border border-violet-300/50 bg-gradient-to-r from-cyan-500 via-violet-500 to-fuchsia-500 font-black uppercase tracking-wide text-white ${effect ? "shadow-[0_0_10px_rgba(139,92,246,0.5)]" : ""} ${px} ${className}`} title="Membership+">
        <Gem className={ic} />
        {showText && <span>MEMBERSHIP+</span>}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-black uppercase tracking-wide bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-amber-950 border border-amber-600/40 shadow-[0_0_10px_rgba(251,191,36,0.5)] ${px} ${className}`}
      title="Membership"
    >
      <Crown className={`${ic} fill-amber-700`} />
      {showText && <span>MEMBERSHIP</span>}
    </span>
  );
}
