import { adminPageMetadata } from "@/features/admin/metadata";
import { HotelsView } from "@/features/admin/views/hotels-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return adminPageMetadata(params, "hotels");
}

export default function AdminHotelsPage() {
  return <HotelsView />;
}
