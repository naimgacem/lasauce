import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { LogoMark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { PrintButton } from "@/features/hotels/public/print-button";
import { QrCode } from "@/features/hotels/public/qr-code";
import { Link } from "@/i18n/navigation";
import { asLocale, dirFor, type Locale } from "@/i18n/routing";
import { ROUTES } from "@/lib/routes";
import { fetchHotel, hotelReportUrl } from "@/services/server/hotels";

type Props = { params: Promise<{ locale: string; slug: string }> };

/** Arabic first, as on most signs in Algerian hotels; English for foreign guests. */
const POSTER_LOCALES: readonly Locale[] = ["ar", "fr", "en"];

const PRINT_CSS = `
@page { size: A4 portrait; margin: 0; }
@media print {
  html, body { background: #fff !important; }
  .poster-toolbar { display: none !important; }
  .poster-stage { padding: 0 !important; background: #fff !important; }
  .poster-sheet { box-shadow: none !important; border-radius: 0 !important; }
}
`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale: raw } = await params;
  const locale = asLocale(raw);
  const t = await getTranslations({ locale, namespace: "hotels.poster" });
  const hotel = await fetchHotel(slug);
  return {
    title: hotel ? t("pageTitle", { name: hotel.name }) : t("pageTitleFallback"),
    robots: { index: false, follow: false },
  };
}

export default async function HotelPosterPage({ params }: Props) {
  const { slug, locale: raw } = await params;
  const locale = asLocale(raw);
  const hotel = await fetchHotel(slug);
  if (!hotel) notFound();

  const t = await getTranslations({ locale, namespace: "hotels.poster" });
  const blocks = await Promise.all(
    POSTER_LOCALES.map(async (l) => ({
      locale: l,
      t: await getTranslations({ locale: l, namespace: "hotels.poster" }),
    })),
  );
  const reportUrl = hotelReportUrl(hotel.slug);
  const shownUrl = reportUrl.replace(/^https?:\/\//, "");
  const host = new URL(reportUrl).host;

  return (
    <div className="poster-stage min-h-screen bg-muted/60 px-4 py-6 print:p-0">
      <style>{PRINT_CSS}</style>

      <div className="poster-toolbar mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ms-2">
          <Link href={ROUTES.hotel(hotel.slug)}>
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
            {t("back")}
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          <p className="hidden text-caption text-muted-foreground sm:block">{t("hint")}</p>
          <PrintButton label={t("print")} />
        </div>
      </div>

      <article
        dir="ltr"
        className="poster-sheet mx-auto flex h-[297mm] w-[210mm] flex-col overflow-hidden rounded-md bg-white px-[16mm] py-[14mm] text-[#0d1210] shadow-lg"
      >
        <header className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
            <LogoMark className="h-8 w-8" />
            sabtou <span className="font-normal text-[#4b5a52]">hotels</span>
          </span>
          {hotel.stars ? (
            <span className="text-[18px] text-[#9a7b2f]" aria-hidden>
              {"★".repeat(hotel.stars)}
            </span>
          ) : null}
        </header>

        <div className="mt-[10mm] text-center">
          <h1 className="text-[34px] font-bold leading-tight tracking-tight">{hotel.name}</h1>
          <p className="mt-1 text-[14px] text-[#4b5a52]">{hotel.city}</p>
        </div>

        <div className="mt-[8mm] space-y-[2mm] text-center">
          {blocks.map(({ locale: l, t: tl }) => (
            <p
              key={l}
              lang={l}
              dir={dirFor(l)}
              className="text-[26px] font-semibold leading-snug"
              style={l === "ar" ? { fontFamily: "var(--font-arabic), sans-serif" } : undefined}
            >
              {tl("headline")}
            </p>
          ))}
        </div>

        <div className="mt-[8mm] flex flex-col items-center">
          <QrCode
            value={reportUrl}
            label={t("qrLabel", { name: hotel.name })}
            className="h-[78mm] w-[78mm] rounded-[3mm] border-[1.5mm] border-[#1F4C36] p-[2mm]"
          />
          <p className="mt-[3mm] font-mono text-[11px] text-[#4b5a52]">{shownUrl}</p>
        </div>

        <div className="mt-[8mm] grid grid-cols-3 gap-[6mm] text-center">
          {blocks.map(({ locale: l, t: tl }) => (
            <div
              key={l}
              lang={l}
              dir={dirFor(l)}
              className="space-y-[2mm] rounded-[3mm] bg-[#f1f5f2] p-[4mm]"
              style={l === "ar" ? { fontFamily: "var(--font-arabic), sans-serif" } : undefined}
            >
              <p className="text-[13px] font-semibold">{tl("scan")}</p>
              <p className="text-[11.5px] leading-relaxed text-[#36433c]">{tl("body")}</p>
              <p className="text-[11px] font-medium text-[#1F4C36]">
                {tl("kept", { days: hotel.retention_days })}
              </p>
            </div>
          ))}
        </div>

        <footer className="mt-auto flex items-end justify-between border-t border-[#dfe6e1] pt-[4mm] text-[11px] text-[#4b5a52]">
          <span dir="ltr">☎ {hotel.phone}</span>
          <span dir="ltr" className="font-medium">
            {host}
          </span>
        </footer>
      </article>
    </div>
  );
}
