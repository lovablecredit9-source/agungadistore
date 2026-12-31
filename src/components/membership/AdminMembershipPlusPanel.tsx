import AdminMembershipUltimatePanel from "./AdminMembershipUltimatePanel";
/** Same admin controls for both upper store tiers; legacy props retained for existing callers. */
export default function AdminMembershipPlusPanel(_props: { plans: Record<string, any>[]; history: Record<string, any>[]; nameMap: Record<string, { username: string }> }) {
  return <AdminMembershipUltimatePanel initialTier="plus" />;
}
