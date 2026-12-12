import { staffPageMetadata } from "@/features/hotels/metadata";
import { OverviewView } from "@/features/hotels/staff/overview-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "overview");
}

export default function HotelOverviewPage() {
  return <OverviewView />;
}
