import ThreeTierMembership from "./ThreeTierMembership";
/** Compatibility entrypoint; all tiers use the same purchase and reward surface. */
export default function MembershipPlusSection({ visitorId, onLoginRequired }: { visitorId: string | null; premiumActive: boolean; onLoginRequired: () => void }) {
 return <ThreeTierMembership visitorId={visitorId} onLoginRequired={onLoginRequired} />;
}
