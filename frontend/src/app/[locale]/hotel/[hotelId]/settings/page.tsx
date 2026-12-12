import { staffPageMetadata } from "@/features/hotels/metadata";
import { SettingsView } from "@/features/hotels/staff/settings-view";

type Props = { params: Promise<{ locale: string }> };

export function generateMetadata({ params }: Props) {
  return staffPageMetadata(params, "settings");
}

export default function HotelSettingsPage() {
  return <SettingsView />;
}
