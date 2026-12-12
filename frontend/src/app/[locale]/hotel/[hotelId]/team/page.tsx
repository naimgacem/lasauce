import { staffPageMetadata } from "@/features/hotels/metadata";
import { TeamView } from "@/features/hotels/staff/team-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "team");
}

export default function HotelTeamPage() {
  return <TeamView />;
}
