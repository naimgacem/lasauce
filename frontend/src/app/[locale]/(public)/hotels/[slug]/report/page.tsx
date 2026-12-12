import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Hourglass, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

/** The guest request form arrives with the requests phase; until then, the desk's phone. */
export default async function HotelReportPage({ params }: Props) {
  const { slug, locale: raw } = await params;
  const locale = asLocale(raw);
  const hotel = await fetchHotel(slug);
  if (!hotel) notFound();
  const t = await getTranslations({ locale, namespace: "hotels.report" });

  return (
    <div className="container max-w-xl space-y-6 py-10 md:py-14">
      <Button asChild variant="ghost" size="sm" className="-ms-2">
        <Link href={ROUTES.hotel(hotel.slug)}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          {hotel.name}
        </Link>
      </Button>
      <Card>
        <CardContent className="space-y-4 p-6 text-center">
          <Hourglass className="mx-auto h-8 w-8 text-primary" aria-hidden />
          <h1 className="text-heading-2">{t("soonTitle")}</h1>
          <p className="text-body-sm text-muted-foreground">{t("soonBody", { name: hotel.name })}</p>
          <Button asChild variant="outline">
            <a href={`tel:${hotel.phone.replace(/[^\d+]/g, "")}`}>
              <Phone className="h-4 w-4" aria-hidden />
              <bdi dir="ltr">{hotel.phone}</bdi>
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
