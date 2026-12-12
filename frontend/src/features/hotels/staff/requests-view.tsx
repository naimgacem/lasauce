"use client";

import { ConciergeBell, ImageOff, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestStatusBadge } from "@/features/hotels/guest/guest-request-view";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { formatConfidence, formatDate, formatRelative } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/types/hotel";
import { useHotelRequests } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";

const TABS: (RequestStatus | "all")[] = ["open", "waiting", "approved", "closed", "declined", "all"];

export function RequestsView() {
  const t = useTranslations("hotelStaff.requests");
  const ts = useTranslations("hotelEnums.requestStatus");
  const tr = useTranslations("hotelEnums.returnStatus");
  const locale = useLocale();
  const { hotelId } = useHotelContext();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab = (params.get("status") as RequestStatus | "all" | null) ?? "open";
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const { data, isPending, isError, refetch } = useHotelRequests(hotelId, {
    status: tab === "all" ? undefined : tab,
    page,
  });

  const go = (next: Record<string, string | undefined>) => {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    router.replace(`${pathname}?${q}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <div className="flex flex-wrap gap-1 border-b" role="tablist">
        {TABS.map((key) => {
          const count = key === "all" ? undefined : data?.counts[key];
          return (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => go({ status: key, page: undefined })}
              className={cn(
                "-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-body-sm transition-colors",
                tab === key
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {key === "all" ? t("all") : ts(key)}
              {count ? (
                <span className="rounded-full bg-muted px-1.5 text-caption tabular-nums">{count}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState icon={ConciergeBell} title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {data.items.map((r) => (
              <li key={r.id}>
                <Link
                  href={ROUTES.staffRequest(hotelId, r.id)}
                  className="flex items-center gap-4 p-4 transition-colors hover:bg-accent/40"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border bg-muted">
                    {r.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                      <img src={r.photo_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <ImageOff className="h-5 w-5" aria-hidden />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <bdi className="font-mono text-caption text-muted-foreground">{r.reference}</bdi>
                      <RequestStatusBadge status={r.status} />
                      {r.return_status ? (
                        <Badge variant="outline">{tr(r.return_status)}</Badge>
                      ) : null}
                    </div>
                    <p className="truncate font-medium">{r.title}</p>
                    <p className="truncate text-caption text-muted-foreground">
                      <bdi>{r.booking_name}</bdi> ·{" "}
                      {t("stay", { from: formatDate(r.check_in, locale), to: formatDate(r.check_out, locale) })}
                      {r.room_number ? ` · ${t("room", { room: r.room_number })}` : ""}
                    </p>
                  </div>
                  <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                    {r.best_confidence !== null ? (
                      <Badge variant={r.best_confidence >= 0.7 ? "found-soft" : "secondary"} className="gap-1">
                        <Sparkles className="h-3 w-3" aria-hidden />
                        {formatConfidence(r.best_confidence, locale)}
                      </Badge>
                    ) : null}
                    <span className="text-caption text-muted-foreground">
                      {formatRelative(r.created_at, locale)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {data.total_pages > 1 ? (
            <Pagination
              page={data.page}
              totalPages={data.total_pages}
              total={data.total}
              onPageChange={(p: number) => go({ page: String(p) })}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
