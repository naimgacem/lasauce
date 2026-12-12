import { adminPageMetadata } from "@/features/admin/metadata";
import { HotelReturnsView } from "@/features/admin/views/hotel-returns-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return adminPageMetadata(params, "hotelReturns");
}

export default function AdminHotelReturnsPage() {
  return <HotelReturnsView />;
}
