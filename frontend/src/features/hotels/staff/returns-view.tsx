"use client";

import * as React from "react";
import { KeyRound, Package, PackageCheck, Truck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Spinner } from "@/components/feedback/loading";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { formatPrice, formatRelative } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { StaffReturnSummary } from "@/types/hotel";
import { useHandover, useHotelReturns } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";
import { VerifyPickupDialog } from "./request-detail-view";

const TABS = ["active", "completed", "all"] as const;

function Row({ ret }: { ret: StaffReturnSummary }) {
  const t = useTranslations("hotelStaff.returns");
  const tr = useTranslations("hotelEnums.returnStatus");
  const tm = useTranslations("hotelEnums.returnMethod");
  const locale = useLocale();
  const { hotelId, isSuspended } = useHotelContext();
  const handover = useHandover(hotelId);
  const [verifying, setVerifying] = React.useState(false);
  const Icon = ret.method === "courier" ? Truck : ret.status === "completed" ? PackageCheck : KeyRound;
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={ROUTES.staffRequest(hotelId, ret.request_id)} className="font-medium hover:underline">
            {ret.item_title}
          </Link>
          <Badge variant="outline">{tr(ret.status)}</Badge>
          {ret.method ? <Badge variant="secondary">{tm(ret.method)}</Badge> : null}
        </div>
        <p className="text-caption text-muted-foreground">
          <bdi className="font-mono">{ret.item_reference}</bdi> → <bdi className="font-mono">{ret.request_reference}</bdi> ·{" "}
          <bdi>{ret.guest_name}</bdi>
          {ret.storage_location ? ` · ${ret.storage_location}` : ""} · {formatRelative(ret.updated_at, locale)}
        </p>
        {ret.shipment?.tracking_number ? (
          <p className="text-caption text-muted-foreground">
            {t("tracking")} <bdi className="font-mono">{ret.shipment.tracking_number}</bdi>
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {ret.hotel_share && ret.status === "completed" ? (
          <span className="text-caption text-found">+{formatPrice(ret.hotel_share, "dzd", locale)}</span>
        ) : null}
        {ret.status === "awaiting_pickup" ? (
          <>
            <Button size="sm" onClick={() => setVerifying(true)} disabled={isSuspended}>
              <KeyRound className="h-4 w-4" aria-hidden />
              {t("verifyTitle")}
            </Button>
            <VerifyPickupDialog
              ret={{ id: ret.id, method: ret.method, proxy_name: null }}
              open={verifying}
              onClose={() => setVerifying(false)}
            />
          </>
        ) : null}
        {ret.status === "preparing" ? (
          <Button size="sm" onClick={() => handover.mutate(ret.id)} disabled={handover.isPending || isSuspended}>
            {handover.isPending ? <Spinner /> : <Package className="h-4 w-4" aria-hidden />}
            {t("handedOver")}
          </Button>
        ) : null}
      </div>
    </li>
  );
}

export function ReturnsView() {
  const t = useTranslations("hotelStaff.returns");
  const { hotelId } = useHotelContext();
  const [tab, setTab] = React.useState<(typeof TABS)[number]>("active");
  const { data, isPending, isError, refetch } = useHotelReturns(hotelId, tab === "all" ? undefined : tab);
  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <div className="flex gap-1 border-b" role="tablist">
        {TABS.map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-body-sm",
              tab === key ? "border-primary font-medium" : "border-transparent text-muted-foreground",
            )}
          >
            {t(`tab.${key}`)}
          </button>
        ))}
      </div>
      {isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState icon={PackageCheck} title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {data.map((ret) => (
            <Row key={ret.id} ret={ret} />
          ))}
        </ul>
      )}
    </div>
  );
}
