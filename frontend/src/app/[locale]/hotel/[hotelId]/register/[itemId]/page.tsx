import { staffPageMetadata } from "@/features/hotels/metadata";
import { ItemDetailView } from "@/features/hotels/staff/item-detail-view";

type Props = { params: Promise<{ locale: string; itemId: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "item");
}

export default async function HotelItemPage({ params }: Props) {
  const { itemId } = await params;
  return <ItemDetailView key={itemId} itemId={itemId} />;
}
