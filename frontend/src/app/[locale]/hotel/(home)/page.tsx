import { staffPageMetadata } from "@/features/hotels/metadata";
import { StaffHome } from "@/features/hotels/staff/staff-home";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "home");
}

export default function HotelHomePage() {
  return <StaffHome />;
}
