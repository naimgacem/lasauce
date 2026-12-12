import { staffPageMetadata } from "@/features/hotels/metadata";
import { RequestDetailView } from "@/features/hotels/staff/request-detail-view";

type Props = { params: Promise<{ locale: string; requestId: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "request");
}

export default async function HotelRequestPage({ params }: Props) {
  const { requestId } = await params;
  return <RequestDetailView key={requestId} requestId={requestId} />;
}
