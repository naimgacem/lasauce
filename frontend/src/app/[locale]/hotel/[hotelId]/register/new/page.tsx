import { staffPageMetadata } from "@/features/hotels/metadata";
import { NewItemView } from "@/features/hotels/staff/new-item-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "newItem");
}

export default function HotelNewItemPage() {
  return <NewItemView />;
}
