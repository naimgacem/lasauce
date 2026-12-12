"use client";

import { AlertTriangle, Clock, ClipboardList, Plus, QrCode } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { formatDate, formatNumber } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import { useHotelOverview } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";
import { HotelStatusBadge } from "./status-badge";

function Figure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 p-4">
        <p className="text-caption text-muted-foreground">{label}</p>
        <p className="text-heading-2 tabular-nums">{value}</p>
        {hint ? <p className="text-caption text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export function OverviewView() {
  const t = useTranslations("hotelStaff.overview");
  const locale = useLocale();
  const { hotelId, membership, isSuspended } = useHotelContext();
  const { hotel } = membership;
  const { data, isError, refetch } = useHotelOverview(hotelId);
  const n = (value: number | undefined) => (value === undefined ? "—" : formatNumber(value, locale));

  return (
    <div className="space-y-6">
      <PageHeader title={hotel.name} description={t("description")}>
        <div className="flex flex-wrap gap-2">
          <Button asChild disabled={isSuspended}>
            <Link href={ROUTES.staffNewItem(hotelId)}>
              <Plus className="h-4 w-4" aria-hidden />
              {t("logItem")}
            </Link>
          </Button>
          {hotel.status === "verified" ? (
            <Button asChild variant="outline">
              <a href={`/${locale}${ROUTES.hotelPoster(hotel.slug)}`} target="_blank" rel="noopener">
                <QrCode className="h-4 w-4" aria-hidden />
                {t("poster")}
              </a>
            </Button>
          ) : null}
        </div>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <HotelStatusBadge status={hotel.status} />
        {hotel.verified_at ? (
          <span className="text-caption text-muted-foreground">
            {t("verifiedOn", { date: formatDate(hotel.verified_at, locale) })}
          </span>
        ) : null}
      </div>

      {hotel.status === "pending" ? (
        <div className="flex gap-3 rounded-xl border border-processing/30 bg-processing/5 p-4">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-processing" aria-hidden />
          <div className="space-y-1">
            <p className="font-medium">{t("pendingTitle")}</p>
            <p className="text-body-sm text-muted-foreground">{t("pendingBody")}</p>
          </div>
        </div>
      ) : null}
      {isSuspended ? (
        <div className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
          <div className="space-y-1">
            <p className="font-medium">{t("suspendedTitle")}</p>
            <p className="text-body-sm text-muted-foreground">
              {hotel.suspension_reason ?? t("suspendedBody")}
            </p>
          </div>
        </div>
      ) : null}

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link href={ROUTES.staffRequests(hotelId)} className="rounded-xl transition-shadow hover:shadow-md">
            <Figure label={t("requestsOpen")} value={n(data?.requests_open)} hint={t("requestsOpenHint")} />
          </Link>
          <Link href={ROUTES.staffReturns(hotelId)} className="rounded-xl transition-shadow hover:shadow-md">
            <Figure label={t("returnsActive")} value={n(data?.returns_active)} hint={t("returnsActiveHint")} />
          </Link>
          <Figure label={t("stored")} value={n(data?.items_stored)} hint={t("storedHint")} />
          <Figure label={t("reserved")} value={n(data?.items_reserved)} hint={t("reservedHint")} />
          <Figure label={t("returned")} value={n(data?.items_returned)} />
          <Figure label={t("team")} value={n(data?.members)} />
        </div>
      )}

      {data && (data.items_due_soon > 0 || data.items_overdue > 0) ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <ClipboardList className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
              <div>
                <p className="font-medium">{t("dueTitle", { count: data.items_due_soon })}</p>
                <p className="text-body-sm text-muted-foreground">
                  {data.items_overdue > 0
                    ? t("overdueBody", { count: data.items_overdue })
                    : t("dueBody")}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`${ROUTES.staffRegister(hotelId)}?due=7`}>{t("reviewDue")}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
