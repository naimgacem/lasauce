import type { Metadata } from "next";

import { AuthGuard } from "@/features/auth/guards/auth-guard";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Sabtou Hotels staff area: signed-in users only; each hotel checks membership. */
export default function HotelStaffLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
