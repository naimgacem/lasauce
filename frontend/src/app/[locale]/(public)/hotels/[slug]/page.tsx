import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, MapPin, Phone, Send } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { QrCode } from "@/features/hotels/public/qr-code";
import { Stars } from "@/features/hotels/public/stars";
import { Link } from "@/i18n/navigation";
import { asLocale } from "@/i18n/routing";
import { wilayaName } from "@/lib/algeria-wilayas";
import { localeAlternates } from "@/lib/metadata";
import { ROUTES } from "@/lib/routes";
import { fetchHotel, hotelReportUrl } from "@/services/server/hotels";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale: raw } = await params;
  const locale = asLocale(raw);
  const t = await getTranslations({ locale, namespace: "hotels.meta" });
  const hotel = await fetchHotel(slug);
  if (!hotel) return { title: t("notFound"), robots: { index: false, follow: false } };
  const title = t("hotelTitle", { name: hotel.name });
  const description = t("hotelDescription", { name: hotel.name, city: hotel.city });
  return {
    title,
    description,
    alternates: localeAlternates(locale, ROUTES.hotel(hotel.slug)),
    openGraph: { title, description, url: `/${locale}${ROUTES.hotel(hotel.slug)}` },
  };
}

export default async function HotelPage({ params }: Props) {
  const { slug, locale: raw } = await params;
  const locale = asLocale(raw);
  const hotel = await fetchHotel(slug);
  if (!hotel) notFound();
  const t = await getTranslations({ locale, namespace: "hotels.page" });
  const place = [hotel.city, wilayaName(hotel.wilaya_code, locale)].filter(Boolean).join(", ");

  return (
    <div className="container max-w-5xl space-y-8 py-8 md:py-12">
      <Button asChild variant="ghost" size="sm" className="-ms-2">
        <Link href={ROUTES.hotels}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          {t("back")}
        </Link>
      </Button>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <div className="space-y-2">
            <p className="text-overline text-primary">{t("eyebrow")}</p>
            <h1 className="text-heading-1">{hotel.name}</h1>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-muted-foreground">
              <Stars count={hotel.stars} label={t("stars", { count: hotel.stars ?? 0 })} />
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden />
                {place}
              </span>
            </p>
          </div>

          <Card>
            <CardContent className="space-y-4 p-6">
              <h2 className="text-heading-3">{t("lostTitle")}</h2>
              <p className="text-body-sm text-muted-foreground">{t("lostBody")}</p>
              <ol className="space-y-2 text-body-sm">
                {(["step1", "step2", "step3"] as const).map((key, i) => (
                  <li key={key} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-caption font-medium text-primary">
                      {i + 1}
                    </span>
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ol>
              <Button asChild size="lg">
                <Link href={ROUTES.hotelReport(hotel.slug)}>
                  <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                  {t("cta")}
                </Link>
              </Button>
            </CardContent>
          </Card>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="text-caption text-muted-foreground">{t("address")}</dt>
              <dd className="text-body-sm">{hotel.address}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-caption text-muted-foreground">{t("phone")}</dt>
              <dd className="text-body-sm">
                <a
                  href={`tel:${hotel.phone.replace(/[^\d+]/g, "")}`}
                  className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden />
                  <bdi dir="ltr">{hotel.phone}</bdi>
                </a>
              </dd>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-caption text-muted-foreground">{t("keptLabel")}</dt>
              <dd className="inline-flex items-center gap-1.5 text-body-sm">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                {t("kept", { days: hotel.retention_days })}
              </dd>
            </div>
          </dl>
        </div>

        <aside className="space-y-3 lg:pt-14">
          <Card>
            <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
              <QrCode
                value={hotelReportUrl(hotel.slug)}
                label={t("qrLabel", { name: hotel.name })}
                className="h-48 w-48 rounded-lg"
              />
              <p className="text-body-sm font-medium">{t("qrTitle")}</p>
              <p className="text-caption text-muted-foreground">{t("qrBody")}</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
