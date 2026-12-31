import { Crown, Flame, Gem } from "lucide-react";
import { TIER_LOOK, TIER_NAME, type PaidTier } from "@/lib/memberTier";

interface Props {
  size?: "xs" | "sm" | "md";
  className?: string;
  showText?: boolean;
  tier?: PaidTier;
  /** Efek glow/api tier; pengguna bisa mematikannya. */
  effect?: boolean;
}

/** Badge tier Membership: oranye (Membership), merah (Membership+), hijau berapi (Membership++). */
export default function PremiumBadge({ size = "sm", className = "", showText = true, tier = "premium", effect = true }: Props) {
  const px = size === "xs" ? "px-1.5 py-0.5 text-[8px]" : size === "md" ? "px-2.5 py-1 text-[11px]" : "px-2 py-0.5 text-[9px]";
  const ic = size === "xs" ? "w-2.5 h-2.5" : size === "md" ? "w-3.5 h-3.5" : "w-3 h-3";
  const look = TIER_LOOK[tier];
  const Icon = tier === "plusplus" ? Flame : tier === "plus" ? Gem : Crown;
  return (
    <span data-tier={tier} title={TIER_NAME[tier]}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border font-black uppercase tracking-wide ${look.badge} ${effect ? look.glow : ""} ${px} ${className}`}>
      <Icon className={ic} aria-hidden />
      {showText && <span>{TIER_NAME[tier].toUpperCase()}</span>}
    </span>
  );
}
