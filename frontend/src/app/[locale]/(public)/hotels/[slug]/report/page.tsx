import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { RequestForm } from "@/features/hotels/public/request-form";
import { Link } from "@/i18n/navigation";
import { asLocale } from "@/i18n/routing";
import { ROUTES } from "@/lib/routes";
import { fetchHotel } from "@/services/server/hotels";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale: raw } = await params;
  const locale = asLocale(raw);
  const t = await getTranslations({ locale, namespace: "hotels.meta" });
  const hotel = await fetchHotel(slug);
  return {
    title: hotel ? t("reportTitle", { name: hotel.name }) : t("notFound"),
    robots: { index: false, follow: false },
  };
}

/** The guest's request form: one page, no account. */
export default async function HotelReportPage({ params }: Props) {
  const { slug, locale: raw } = await params;
  const locale = asLocale(raw);
  const hotel = await fetchHotel(slug);
  if (!hotel) notFound();
  const t = await getTranslations({ locale, namespace: "hotels.form" });

  return (
    <div className="container max-w-3xl space-y-8 py-8 md:py-12">
      <Button asChild variant="ghost" size="sm" className="-ms-2">
        <Link href={ROUTES.hotel(hotel.slug)}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          {hotel.name}
        </Link>
      </Button>
      <div className="space-y-2">
        <p className="text-overline text-primary">{hotel.name}</p>
        <h1 className="text-heading-1">{t("title")}</h1>
        <p className="max-w-prose text-body-sm text-muted-foreground">{t("lead")}</p>
        <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
          <Phone className="h-3.5 w-3.5" aria-hidden />
          {t("urgent")} <bdi dir="ltr">{hotel.phone}</bdi>
        </p>
      </div>
      <RequestForm slug={hotel.slug} hotelName={hotel.name} />
    </div>
  );
}
