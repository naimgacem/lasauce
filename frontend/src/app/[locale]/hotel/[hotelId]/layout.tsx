import { Suspense } from "react";

import { FullPageLoader } from "@/components/feedback/loading";
import { HotelMemberGuard } from "@/features/hotels/staff/hotel-context";
import { HotelShell } from "@/features/hotels/staff/hotel-shell";

type Props = { children: React.ReactNode; params: Promise<{ hotelId: string }> };

/** One hotel's staff area. The guard runs before the shell renders. */
export default async function HotelLayout({ children, params }: Props) {
  const { hotelId } = await params;
  return (
    <HotelMemberGuard hotelId={hotelId}>
      <HotelShell>
        {/* The register reads its filters from the URL (`useSearchParams`). */}
        <Suspense fallback={<FullPageLoader />}>{children}</Suspense>
      </HotelShell>
    </HotelMemberGuard>
  );
}
