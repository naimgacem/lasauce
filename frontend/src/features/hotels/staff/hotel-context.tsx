"use client";

import * as React from "react";
import { Building2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { FullPageLoader } from "@/components/feedback/loading";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { ROUTES } from "@/lib/routes";
import type { Membership } from "@/types/hotel";
import { useMyHotels } from "../hooks/use-hotel-staff";

interface HotelContextValue {
  hotelId: string;
  membership: Membership;
  isOwner: boolean;
  isSuspended: boolean;
}

const HotelContext = React.createContext<HotelContextValue | null>(null);

/** The current hotel and the signed-in user's role in it. */
export function useHotelContext(): HotelContextValue {
  const value = React.useContext(HotelContext);
  if (!value) throw new Error("useHotelContext() must be used inside <HotelMemberGuard>");
  return value;
}

/**
 * Renders the staff area only for a member of the hotel in the URL. The API
 * enforces the same rule (it answers 404 to anyone else); this guard just
 * avoids showing a frame that would fill with errors.
 */
export function HotelMemberGuard({
  hotelId,
  children,
}: {
  hotelId: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("hotelStaff.guard");
  const { data, isPending, isError, refetch } = useMyHotels();

  if (isPending) return <FullPageLoader />;
  if (isError) {
    return (
      <div className="container max-w-xl py-16">
        <ErrorState onRetry={() => refetch()} />
      </div>
    );
  }
  const membership = data?.find((m) => m.hotel.id === hotelId);
  if (!membership) {
    return (
      <div className="container max-w-xl py-16">
        <EmptyState
          icon={Building2}
          title={t("notMemberTitle")}
          description={t("notMemberBody")}
          action={
            <Button asChild>
              <Link href={ROUTES.staffHome}>{t("myHotels")}</Link>
            </Button>
          }
        />
      </div>
    );
  }
  const value: HotelContextValue = {
    hotelId,
    membership,
    isOwner: membership.role === "owner",
    isSuspended: membership.hotel.status === "suspended",
  };
  return <HotelContext.Provider value={value}>{children}</HotelContext.Provider>;
}
