"use client";

import * as React from "react";
import { ImageOff, Plus, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import { AREA_ICON, daysUntil } from "@/lib/hotel";
import { ROUTES } from "@/lib/routes";
import { FOUND_ITEM_STATUSES, type FoundItem, type FoundItemStatus } from "@/types/hotel";
import { useRegister } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";
import { ItemStatusBadge } from "./status-badge";

const ALL = "all";
const PAGE_SIZE = 20;

export function RetentionBadge({ item }: { item: FoundItem }) {
  const t = useTranslations("hotelStaff.register");
  if (item.status !== "stored") return null;
  const days = daysUntil(item.retention_until);
  if (days < 0) return <Badge variant="destructive-soft">{t("overdue")}</Badge>;
  if (days <= 7) return <Badge variant="processing-soft">{t("daysLeft", { count: days })}</Badge>;
  return <span className="text-caption text-muted-foreground">{t("daysLeft", { count: days })}</span>;
}

function Thumb({ item }: { item: FoundItem }) {
  const Icon = AREA_ICON[item.found_area];
  const photo = item.images[0];
  return (
    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border bg-muted">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed, private, short-lived URL
        <img src={photo.url} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
          {Icon ? <Icon className="h-5 w-5" aria-hidden /> : <ImageOff className="h-5 w-5" aria-hidden />}
        </div>
      )}
    </div>
  );
}

export function RegisterView() {
  const t = useTranslations("hotelStaff.register");
  const te = useTranslations("hotelEnums");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { hotelId, isSuspended } = useHotelContext();

  const statusParam = params.get("status");
  const status = FOUND_ITEM_STATUSES.includes(statusParam as FoundItemStatus)
    ? (statusParam as FoundItemStatus)
    : undefined;
  const q = params.get("q") ?? undefined;
  const due = params.get("due") ? Number(params.get("due")) : undefined;
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const [search, setSearch] = React.useState(q ?? "");

  function setParams(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === "") next.delete(key);
      else next.set(key, value);
    }
    if (!("page" in patch)) next.delete("page");
    router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`);
  }

  const { data, isPending, isError, refetch, isPlaceholderData } = useRegister(hotelId, {
    status,
    q,
    due_within_days: Number.isFinite(due) ? due : undefined,
    page,
    page_size: PAGE_SIZE,
  });
  const rows = data?.items ?? [];

  return (
    <div className="space-y-5">
      <PageHeader title={t("title")} description={t("description")}>
        <Button asChild disabled={isSuspended}>
          <Link href={ROUTES.staffNewItem(hotelId)}>
            <Plus className="h-4 w-4" aria-hidden />
            {t("logItem")}
          </Link>
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="relative min-w-[14rem] flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setParams({ q: search.trim() || undefined });
          }}
        >
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="ps-9"
            aria-label={t("searchPlaceholder")}
          />
        </form>
        <Select
          value={status ?? ALL}
          onValueChange={(value) => setParams({ status: value === ALL ? undefined : value })}
        >
          <SelectTrigger className="h-10 w-auto min-w-[10rem]" aria-label={t("filterStatus")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allStatuses")}</SelectItem>
            {FOUND_ITEM_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {te(`itemStatus.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant={due ? "secondary" : "outline"}
          onClick={() => setParams({ due: due ? undefined : "7" })}
          aria-pressed={Boolean(due)}
        >
          {t("dueSoon")}
        </Button>
      </div>

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !isPending && rows.length === 0 ? (
        <EmptyState
          title={status || q || due ? t("noResults") : t("emptyTitle")}
          description={status || q || due ? undefined : t("emptyBody")}
        />
      ) : (
        <ul
          className={`divide-y rounded-xl border ${isPlaceholderData ? "opacity-60" : ""}`}
          aria-busy={isPending}
        >
          {isPending
            ? Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="h-[5.5rem] animate-pulse bg-muted/30" />
              ))
            : rows.map((item) => (
                <li key={item.id}>
                  <Link
                    href={ROUTES.staffItem(hotelId, item.id)}
                    className="flex items-center gap-4 p-4 transition-colors hover:bg-accent/50"
                  >
                    <Thumb item={item} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <bdi dir="ltr" className="font-mono text-caption text-muted-foreground">
                          {item.reference}
                        </bdi>
                        <ItemStatusBadge status={item.status} />
                        {item.is_document ? <Badge variant="outline">{t("document")}</Badge> : null}
                        {item.is_cash ? <Badge variant="outline">{t("cash")}</Badge> : null}
                      </div>
                      <p className="truncate font-medium">{item.title}</p>
                      <p className="truncate text-caption text-muted-foreground">
                        {te(`area.${item.found_area}`)}
                        {item.room_number ? ` · ${t("room", { room: item.room_number })}` : ""}
                        {" · "}
                        {formatDate(item.found_at, locale)}
                      </p>
                    </div>
                    <div className="hidden shrink-0 sm:block">
                      <RetentionBadge item={item} />
                    </div>
                  </Link>
                </li>
              ))}
        </ul>
      )}

      {data && data.total_pages > 1 ? (
        <Pagination
          page={data.page}
          totalPages={data.total_pages}
          total={data.total}
          onPageChange={(value) => setParams({ page: String(value) })}
        />
      ) : null}
    </div>
  );
}
