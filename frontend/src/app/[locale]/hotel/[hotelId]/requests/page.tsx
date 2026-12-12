import { staffPageMetadata } from "@/features/hotels/metadata";
import { RequestsView } from "@/features/hotels/staff/requests-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "requests");
}

export default function HotelRequestsPage() {
  return <RequestsView />;
}
