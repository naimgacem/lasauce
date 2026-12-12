import { adminPageMetadata } from "@/features/admin/metadata";
import { HotelDetailView } from "@/features/admin/views/hotel-detail-view";

type Props = { params: Promise<{ locale: string; id: string }> };

export function generateMetadata({ params }: Props) {
  return adminPageMetadata(params, "hotel");
}

export default async function AdminHotelPage({ params }: Props) {
  const { id } = await params;
  return <HotelDetailView hotelId={id} />;
}
