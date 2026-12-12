import { staffPageMetadata } from "@/features/hotels/metadata";
import { JoinForm } from "@/features/hotels/staff/join-form";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "join");
}

export default function HotelJoinPage() {
  return <JoinForm />;
}
