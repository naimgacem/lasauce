"use client";

import { useLocale, useTranslations } from "next-intl";
import { Pagination } from "@/components/shared/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { wilayaName } from "@/lib/algeria-wilayas";
import { formatDate, formatNumber } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import type { HotelStatus } from "@/types/hotel";
import { ClearFilters, FilterBar, FilterSelect, SearchField } from "../components/filter-bar";
import { AdminPageHeader } from "../components/page-header";
import { PersonCell } from "../components/primitives";
import { AdminQueryError, NoResults } from "../components/query-states";
import { HotelStatusLabel } from "../components/status";
import { LinkRow, pick, SkeletonRows } from "../components/table-parts";
import { useAdminHotels } from "../hooks/use-admin-hotels";
import { useUrlFilters } from "../hooks/use-url-filters";

const STATUSES = ["pending", "verified", "suspended"] as const satisfies readonly HotelStatus[];
const PAGE_SIZE = 25;

export function HotelsView() {
  const t = useTranslations("admin.hotels");
  const ts = useTranslations("admin.status.hotel");
  const locale = useLocale();
  const filters = useUrlFilters();

  const query = {
    q: filters.get("q"),
    status: pick(filters.get("status"), STATUSES),
    page: filters.page,
    page_size: PAGE_SIZE,
  };
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useAdminHotels(query);
  const rows = data?.items ?? [];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("title")}
        description={data ? t("description", { count: data.total }) : t("descriptionLoading")}
      />

      <FilterBar>
        <SearchField
          value={query.q}
          onCommit={(q) => filters.set({ q })}
          placeholder={t("searchPlaceholder")}
        />
        <FilterSelect
          label={t("filterStatus")}
          value={query.status}
          onChange={(status) => filters.set({ status })}
          allLabel={t("allStatuses")}
          options={STATUSES.map((status) => ({ value: status, label: ts(status) }))}
        />
        {filters.hasFilters ? <ClearFilters onClear={filters.clear} /> : null}
      </FilterBar>

      {isError && !data ? (
        <AdminQueryError error={error} onRetry={() => refetch()} />
      ) : !isPending && rows.length === 0 ? (
        <NoResults onClear={filters.hasFilters ? filters.clear : undefined} />
      ) : (
        <div className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("colHotel")}</TableHead>
                <TableHead>{t("colStatus")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("colOwner")}</TableHead>
                <TableHead className="hidden text-end sm:table-cell">{t("colItems")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("colApplied")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <SkeletonRows columns={5} />
              ) : (
                rows.map((hotel) => (
                  <LinkRow key={hotel.id} href={ROUTES.adminHotel(hotel.id)}>
                    <TableCell className="max-w-[18rem]">
                      <Link
                        href={ROUTES.adminHotel(hotel.id)}
                        className="block min-w-0 rounded-md focus-visible:ring-offset-0"
                      >
                        <p className="truncate font-medium">{hotel.name}</p>
                        <p className="truncate text-caption text-muted-foreground">
                          {hotel.city} · {wilayaName(hotel.wilaya_code, locale)}
                        </p>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <HotelStatusLabel status={hotel.status} />
                    </TableCell>
                    <TableCell className="hidden max-w-[16rem] md:table-cell">
                      {hotel.owner ? (
                        <PersonCell name={hotel.owner.full_name} email={hotel.owner.email} />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="hidden text-end tabular-nums sm:table-cell">
                      {formatNumber(hotel.items_count, locale)}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                      {formatDate(hotel.created_at, locale)}
                    </TableCell>
                  </LinkRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {data ? (
        <Pagination
          page={data.page}
          totalPages={data.total_pages}
          total={data.total}
          onPageChange={filters.setPage}
        />
      ) : null}
    </div>
  );
}
