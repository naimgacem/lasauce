"use client";

import * as React from "react";
import { Building2, ChevronRight, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { FullPageLoader } from "@/components/feedback/loading";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { ROUTES } from "@/lib/routes";
import { useMyHotels } from "../hooks/use-hotel-staff";
import { HotelStatusBadge } from "./status-badge";

/** `/hotel`: straight to the only hotel, a picker for several, an invitation for none. */
export function StaffHome() {
  const t = useTranslations("hotelStaff.home");
  const router = useRouter();
  const { data, isPending, isError, refetch } = useMyHotels();
  const only = data?.length === 1 ? data[0] : undefined;

  React.useEffect(() => {
    if (only) router.replace(ROUTES.staff(only.hotel.id));
  }, [only, router]);

  if (isPending || only) return <FullPageLoader />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  if (!data?.length) {
    return (
      <EmptyState
        icon={Building2}
        title={t("emptyTitle")}
        description={t("emptyBody")}
        action={
          <Button asChild>
            <Link href={ROUTES.hotelJoin}>
              <Plus className="h-4 w-4" aria-hidden />
              {t("join")}
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")}>
        <Button asChild variant="outline">
          <Link href={ROUTES.hotelJoin}>
            <Plus className="h-4 w-4" aria-hidden />
            {t("join")}
          </Link>
        </Button>
      </PageHeader>
      <ul className="divide-y rounded-xl border">
        {data.map(({ hotel, role }) => (
          <li key={hotel.id}>
            <Link
              href={ROUTES.staff(hotel.id)}
              className="flex items-center gap-4 p-4 transition-colors hover:bg-accent/50"
            >
              <Building2 className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{hotel.name}</p>
                <p className="truncate text-caption text-muted-foreground">
                  {hotel.city} · {t(`role.${role}`)}
                </p>
              </div>
              <HotelStatusBadge status={hotel.status} />
              <ChevronRight className="h-4 w-4 text-muted-foreground rtl:rotate-180" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
