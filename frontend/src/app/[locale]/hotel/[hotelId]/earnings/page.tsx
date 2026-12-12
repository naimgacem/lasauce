import { staffPageMetadata } from "@/features/hotels/metadata";
import { EarningsView } from "@/features/hotels/staff/earnings-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "earnings");
}

export default function HotelEarningsPage() {
  return <EarningsView />;
}
