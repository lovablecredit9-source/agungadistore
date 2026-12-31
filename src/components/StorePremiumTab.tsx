import ThreeTierMembership from "@/components/membership/ThreeTierMembership";
interface Props { visitorId: string | null; onLoginRequired: () => void }
/** Store membership UI: all three tiers share one catalogue, checkout and claim surface. */
export default function StorePremiumTab(props: Props) { return <ThreeTierMembership key={props.visitorId || "guest"} {...props} />; }
