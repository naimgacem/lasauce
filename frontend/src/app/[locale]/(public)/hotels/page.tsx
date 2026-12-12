import type { Metadata } from "next";
import { Building2, ChevronRight, ClipboardCheck, MapPin, Search, Send } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Stars } from "@/features/hotels/public/stars";
import { Link } from "@/i18n/navigation";
import { asLocale } from "@/i18n/routing";
import { wilayaName, wilayasFor } from "@/lib/algeria-wilayas";
import { localeAlternates } from "@/lib/metadata";
import { ROUTES } from "@/lib/routes";
import { fetchHotels } from "@/services/server/hotels";

//  Reads the search from the URL and lists hotels verified since the last build.
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = asLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "hotels.meta" });
  const title = t("directoryTitle");
  const description = t("directoryDescription");
  return {
    title,
    description,
    alternates: localeAlternates(locale, ROUTES.hotels),
    openGraph: { title, description, url: `/${locale}${ROUTES.hotels}` },
  };
}

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function HotelsDirectoryPage({ params, searchParams }: Props) {
  const locale = asLocale((await params).locale);
  const sp = await searchParams;
  const q = first(sp.q).trim().slice(0, 100);
  const wilaya = Number(first(sp.wilaya)) || undefined;
  const page = Math.max(1, Math.floor(Number(first(sp.page)) || 1));
  const t = await getTranslations({ locale, namespace: "hotels.directory" });
  const data = await fetchHotels({ q, wilaya, page });
  const filtered = Boolean(q || wilaya);

  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (wilaya) next.set("wilaya", String(wilaya));
    if (target > 1) next.set("page", String(target));
    const query = next.toString();
    return query ? `${ROUTES.hotels}?${query}` : ROUTES.hotels;
  };

  return (
    <div className="container max-w-5xl space-y-10 py-10 md:py-14">
      <section className="space-y-5">
        <p className="text-overline text-primary">{t("eyebrow")}</p>
        <h1 className="max-w-2xl text-display">{t("title")}</h1>
        <p className="max-w-2xl text-body text-muted-foreground">{t("lead")}</p>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Search, key: "step1" },
            { icon: Send, key: "step2" },
            { icon: ClipboardCheck, key: "step3" },
          ].map(({ icon: Icon, key }, i) => (
            <li key={key} className="flex items-start gap-3 rounded-xl border bg-card p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-body-sm">
                <span className="font-medium">{i + 1}. </span>
                {t(key as "step1" | "step2" | "step3")}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <form
        action={`/${locale}${ROUTES.hotels}`}
        method="get"
        role="search"
        className="flex flex-col gap-2 rounded-xl border bg-card p-3 sm:flex-row"
      >
        <label className="sr-only" htmlFor="hotel-q">
          {t("searchLabel")}
        </label>
        <Input
          id="hotel-q"
          name="q"
          defaultValue={q}
          maxLength={100}
          placeholder={t("searchPlaceholder")}
          className="sm:flex-1"
        />
        <label className="sr-only" htmlFor="hotel-wilaya">
          {t("wilayaLabel")}
        </label>
        <select
          id="hotel-wilaya"
          name="wilaya"
          defaultValue={wilaya ? String(wilaya) : ""}
          className="h-10 rounded-md border border-input bg-background px-3 text-body-sm sm:w-56"
        >
          <option value="">{t("allWilayas")}</option>
          {wilayasFor(locale).map((w) => (
            <option key={w.code} value={w.code}>
              {w.code} · {w.name}
            </option>
          ))}
        </select>
        <Button type="submit">
          <Search className="h-4 w-4" aria-hidden />
          {t("search")}
        </Button>
      </form>

      <section aria-live="polite" className="space-y-4">
        {data === null ? (
          <p className="rounded-xl border border-dashed p-8 text-center text-body-sm text-muted-foreground">
            {t("unavailable")}
          </p>
        ) : data.items.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <Building2 className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden />
            <p className="mt-3 text-heading-4">{filtered ? t("noMatchTitle") : t("emptyTitle")}</p>
            <p className="mt-1 text-body-sm text-muted-foreground">
              {filtered ? t("noMatchBody") : t("emptyBody")}
            </p>
          </div>
        ) : (
          <>
            <p className="text-body-sm text-muted-foreground">
              {t("count", { count: data.total })}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.items.map((hotel) => (
                <li key={hotel.slug}>
                  <Link
                    href={ROUTES.hotel(hotel.slug)}
                    className="group flex h-full items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Building2 className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="block truncate text-body font-medium">{hotel.name}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-caption text-muted-foreground">
                        <Stars count={hotel.stars} label={t("stars", { count: hotel.stars ?? 0 })} />
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" aria-hidden />
                          {hotel.city}, {wilayaName(hotel.wilaya_code, locale)}
                        </span>
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
            {data.total_pages > 1 ? (
              <nav className="flex items-center justify-between" aria-label={t("pagination")}>
                {page > 1 ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={pageHref(page - 1)}>{t("previous")}</Link>
                  </Button>
                ) : (
                  <span />
                )}
                <span className="text-caption text-muted-foreground">
                  {t("pageOf", { page, total: data.total_pages })}
                </span>
                {page < data.total_pages ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={pageHref(page + 1)}>{t("next")}</Link>
                  </Button>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </>
        )}
      </section>

      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-heading-4">{t("forHotelsTitle")}</p>
            <p className="max-w-xl text-body-sm text-muted-foreground">{t("forHotelsBody")}</p>
          </div>
          <Button asChild variant="outline">
            <Link href={ROUTES.hotelJoin}>{t("forHotelsCta")}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
