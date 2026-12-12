import { staffPageMetadata } from "@/features/hotels/metadata";
import { RegisterView } from "@/features/hotels/staff/register-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "register");
}

export default function HotelRegisterPage() {
  return <RegisterView />;
}
