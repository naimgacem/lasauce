"use client";

import { Lock, Wallet } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import { useEarnings } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";

function Figure({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <Card className={accent ? "border-premium-ink/30 bg-premium-muted/30" : undefined}>
      <CardContent className="space-y-1 p-4">
        <p className="text-caption text-muted-foreground">{label}</p>
        <p className="text-heading-2 tabular-nums">
          <bdi>{value}</bdi>
        </p>
        {hint ? <p className="text-caption text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export function EarningsView() {
  const t = useTranslations("hotelStaff.earnings");
  const locale = useLocale();
  const { hotelId, isOwner, membership } = useHotelContext();
  const { data, isPending, isError, refetch } = useEarnings(hotelId, isOwner);
  const money = (n: number) => formatPrice(n, "dzd", locale);

  if (!isOwner) {
    return <EmptyState icon={Lock} title={t("ownerOnlyTitle")} description={t("ownerOnlyBody")} />;
  }
  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      {isPending ? (
        <Skeleton className="h-28 w-full" />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Figure
              label={t("earned")}
              value={money(data.earned_total)}
              hint={t("earnedHint", { count: data.returns_count })}
            />
            <Figure label={t("paidOut")} value={money(data.paid_out_total)} />
            <Figure label={t("balance")} value={money(data.balance)} hint={t("balanceHint")} accent />
          </div>
          {membership.hotel.payout_method ? (
            <p className="text-caption text-muted-foreground">
              {t("payoutTo", {
                method: membership.hotel.payout_method.toUpperCase(),
                account: membership.hotel.payout_account ?? "",
              })}
            </p>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-heading-4">{t("recent")}</CardTitle>
              </CardHeader>
              <CardContent>
                {data.recent.length === 0 ? (
                  <p className="text-body-sm text-muted-foreground">{t("none")}</p>
                ) : (
                  <ul className="divide-y">
                    {data.recent.map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-body-sm">
                        <span className="min-w-0 truncate">
                          <bdi className="font-mono text-caption">{r.request_reference}</bdi> · {r.item_title}
                        </span>
                        <span className="shrink-0 text-found">+{money(r.hotel_share ?? 0)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-heading-4">{t("payouts")}</CardTitle>
              </CardHeader>
              <CardContent>
                {data.payouts.length === 0 ? (
                  <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
                    <Wallet className="h-4 w-4" aria-hidden />
                    {t("noPayouts")}
                  </p>
                ) : (
                  <ul className="divide-y">
                    {data.payouts.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-body-sm">
                        <span>
                          {formatDate(p.paid_at, locale)} · {p.method.toUpperCase()} ·{" "}
                          <bdi className="font-mono text-caption">{p.reference}</bdi>
                        </span>
                        <span className="shrink-0 font-medium">
                          {money(p.amount)}{" "}
                          <span className="text-caption text-muted-foreground">
                            ({formatNumber(p.returns_count, locale)})
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
