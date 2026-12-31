import { priorityTag } from "@/lib/memberTier";

/** Label antrean bantuan sesuai tier (dari server). Tidak tampil untuk akun tanpa membership. */
export default function MemberPriorityBadge({ tier, className = "" }: { tier: string | null | undefined; className?: string }) {
  const tag = priorityTag(tier);
  if (!tag) return null;
  return <span data-testid="member-priority" data-tier={tier} className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[9px] font-black tracking-wide ${tag.cls} ${className}`}>{tag.label}</span>;
}
