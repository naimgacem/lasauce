import { staffPageMetadata } from "@/features/hotels/metadata";
import { ReturnsView } from "@/features/hotels/staff/returns-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "returns");
}

export default function HotelReturnsPage() {
  return <ReturnsView />;
}
