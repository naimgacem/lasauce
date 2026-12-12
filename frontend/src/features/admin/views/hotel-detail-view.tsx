"use client";

import * as React from "react";
import { BadgeCheck, Ban, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { wilayaName } from "@/lib/algeria-wilayas";
import { formatDate, formatNumber } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import { AuditTrail } from "../components/audit-trail";
import { HotelEarningsPanel } from "../components/hotel-earnings-panel";
import { AdminPageHeader } from "../components/page-header";
import { CopyableId, Fact, Panel, PersonCell } from "../components/primitives";
import { AdminQueryError } from "../components/query-states";
import { ReasonDialog } from "../components/reason-dialog";
import { HotelStatusLabel } from "../components/status";
import { useAdminHotel, useHotelDecisions } from "../hooks/use-admin-hotels";

type Decision = "verify" | "suspend" | "reinstate";

export function HotelDetailView({ hotelId }: { hotelId: string }) {
  const t = useTranslations("admin.hotels");
  const te = useTranslations("hotelEnums");
  const locale = useLocale();
  const { data: hotel, isPending, isError, error, refetch } = useAdminHotel(hotelId);
  const decisions = useHotelDecisions(hotelId);
  const [open, setOpen] = React.useState<Decision | null>(null);

  if (isError) return <AdminQueryError error={error} onRetry={() => refetch()} />;
  if (isPending || !hotel) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted/50" aria-busy />;
  }

  const actions = (
    <div className="flex flex-wrap gap-2">
      {hotel.status === "pending" ? (
        <Button onClick={() => setOpen("verify")}>
          <BadgeCheck className="h-4 w-4" aria-hidden />
          {t("verify")}
        </Button>
      ) : null}
      {hotel.status === "verified" ? (
        <Button variant="outline" onClick={() => setOpen("suspend")}>
          <Ban className="h-4 w-4" aria-hidden />
          {t("suspend")}
        </Button>
      ) : null}
      {hotel.status === "suspended" ? (
        <Button variant="outline" onClick={() => setOpen("reinstate")}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {t("reinstate")}
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={hotel.name}
        description={`${hotel.city} · ${wilayaName(hotel.wilaya_code, locale)}`}
        back={{ href: ROUTES.adminHotels, label: t("backToList") }}
        actions={actions}
      >
        <HotelStatusLabel status={hotel.status} />
      </AdminPageHeader>

      {hotel.status === "suspended" && hotel.suspension_reason ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-body-sm">
          <span className="font-medium">{t("suspendedBecause")}</span> {hotel.suspension_reason}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Panel title={t("identity")} description={t("identityHint")}>
            <dl className="divide-y border-y">
              <Fact label={t("address")}>{hotel.address}</Fact>
              <Fact label={t("phone")}>
                <bdi dir="ltr">{hotel.phone}</bdi>
              </Fact>
              <Fact label={t("email")}>{hotel.email ?? "—"}</Fact>
              <Fact label={t("stars")}>{hotel.stars ? "★".repeat(hotel.stars) : "—"}</Fact>
              <Fact label={t("legalName")}>{hotel.legal_name ?? "—"}</Fact>
              <Fact label={t("registrationNumber")}>
                {hotel.registration_number ? <bdi dir="ltr">{hotel.registration_number}</bdi> : "—"}
              </Fact>
              <Fact label={t("publicPage")}>
                <bdi dir="ltr">/hotels/{hotel.slug}</bdi>
              </Fact>
              <Fact label={t("hotelId")}>
                <CopyableId value={hotel.id} />
              </Fact>
            </dl>
          </Panel>

          <Panel title={t("register")}>
            <dl className="divide-y border-y">
              {(["stored", "reserved", "returned", "disposed"] as const).map((status) => (
                <Fact key={status} label={te(`itemStatus.${status}`)}>
                  {formatNumber(hotel.items_by_status[status] ?? 0, locale)}
                </Fact>
              ))}
              <Fact label={t("retention")}>{t("retentionDays", { count: hotel.retention_days })}</Fact>
              <Fact label={t("courier")}>{hotel.courier_enabled ? t("yes") : t("no")}</Fact>
            </dl>
          </Panel>

          <HotelEarningsPanel hotelId={hotel.id} />
          <AuditTrail title={t("history")} target={{ type: "hotel", id: hotel.id }} />
        </div>

        <div className="space-y-6">
          <Panel title={t("team")}>
            <ul className="space-y-3">
              {hotel.members.map((member) => (
                <li key={member.user.id} className="flex items-center justify-between gap-3">
                  <PersonCell name={member.user.full_name} email={member.user.email} />
                  <span className="shrink-0 text-caption text-muted-foreground">
                    {te(`role.${member.role}`)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title={t("timeline")}>
            <dl className="divide-y border-y">
              <Fact label={t("applied")}>{formatDate(hotel.created_at, locale)}</Fact>
              <Fact label={t("verifiedAt")}>
                {hotel.verified_at ? formatDate(hotel.verified_at, locale) : "—"}
              </Fact>
              <Fact label={t("verifiedBy")}>{hotel.verified_by?.full_name ?? "—"}</Fact>
              <Fact label={t("payout")}>
                {hotel.payout_method ? te(`money.${hotel.payout_method}`) : "—"}
              </Fact>
            </dl>
          </Panel>
        </div>
      </div>

      <ReasonDialog
        open={open === "verify"}
        onOpenChange={(value) => setOpen(value ? "verify" : null)}
        title={t("verifyTitle", { name: hotel.name })}
        description={t("verifyBody")}
        confirmLabel={t("verify")}
        pending={decisions.verify.isPending}
        onConfirm={(reason) => decisions.verify.mutateAsync(reason)}
      />
      <ReasonDialog
        open={open === "suspend"}
        onOpenChange={(value) => setOpen(value ? "suspend" : null)}
        title={t("suspendTitle", { name: hotel.name })}
        description={t("suspendBody")}
        confirmLabel={t("suspend")}
        destructive
        reasonRequired
        pending={decisions.suspend.isPending}
        onConfirm={(reason) => decisions.suspend.mutateAsync(reason ?? "")}
      />
      <ReasonDialog
        open={open === "reinstate"}
        onOpenChange={(value) => setOpen(value ? "reinstate" : null)}
        title={t("reinstateTitle", { name: hotel.name })}
        description={t("reinstateBody")}
        confirmLabel={t("reinstate")}
        pending={decisions.reinstate.isPending}
        onConfirm={(reason) => decisions.reinstate.mutateAsync(reason)}
      />
    </div>
  );
}
