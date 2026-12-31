import { useStorePlus } from "@/hooks/useStorePlus";
import PremiumBadge from "@/components/PremiumBadge";
import { MemberName } from "./MembershipV4Panels";

/**
 * Nama akun dengan warna dan badge tier aktif (oranye / merah / hijau berapi). Tier dan pilihan efek
 * dibaca dari server untuk akun saldo ini; akun tanpa membership tampil sebagai nama biasa.
 */
export default function MemberAccountName({ visitorId, name, className = "", badge = true }: { visitorId: string | null | undefined; name: string; className?: string; badge?: boolean }) {
  const plus = useStorePlus(visitorId ?? null);
  const tier = visitorId ? plus.tier : "none";
  return (
    <span className={`inline-flex min-w-0 max-w-full items-center gap-1.5 ${className}`}>
      <MemberName name={name} tier={tier} effect={!plus.effectOff} className="min-w-0" />
      {badge && tier !== "none" && <PremiumBadge tier={tier} size="xs" showText={false} effect={!plus.effectOff} />}
    </span>
  );
}
