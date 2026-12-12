"use client";

import { FastForward, Truck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Spinner } from "@/components/feedback/loading";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice, formatRelative } from "@/lib/format";
import { useAdminHotelReturns, useAdvanceReturn } from "../hooks/use-admin-hotels";

export function HotelReturnsView() {
  const t = useTranslations("admin.hotelReturns");
  const tr = useTranslations("hotelEnums.returnStatus");
  const ts = useTranslations("hotelEnums.shipmentStatus");
  const locale = useLocale();
  const { data, isPending, isError, refetch } = useAdminHotelReturns();
  const advance = useAdvanceReturn();
  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      {isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState icon={Truck} title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {data.map((r) => {
            const open = r.shipment && !["delivered", "failed", "canceled"].includes(r.shipment.status);
            return (
              <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{r.item_title}</span>
                    <Badge variant="outline">{tr(r.status)}</Badge>
                    {r.shipment ? <Badge variant="secondary">{ts(r.shipment.status)}</Badge> : null}
                  </div>
                  <p className="text-caption text-muted-foreground">
                    <bdi className="font-mono">{r.request_reference}</bdi> · {r.guest_name}
                    {r.shipment?.tracking_number ? (
                      <> · <bdi className="font-mono">{r.shipment.tracking_number}</bdi></>
                    ) : null}{" "}
                    · {formatRelative(r.updated_at, locale)}
                  </p>
                </div>
                <span className="text-body-sm font-medium">
                  {r.total_amount ? formatPrice(r.total_amount, "dzd", locale) : "—"}
                </span>
                {open ? (
                  <Button size="sm" variant="outline" disabled={advance.isPending} onClick={() => advance.mutate(r.id)}>
                    {advance.isPending && advance.variables === r.id ? <Spinner /> : <FastForward className="h-4 w-4" aria-hidden />}
                    {t("advance")}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-caption text-muted-foreground">{t("simulatedNote")}</p>
    </div>
  );
}
