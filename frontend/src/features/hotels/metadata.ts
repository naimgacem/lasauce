import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { asLocale } from "@/i18n/routing";

type StaffPage =
  | "home"
  | "join"
  | "overview"
  | "register"
  | "newItem"
  | "item"
  | "team"
  | "settings"
  | "requests"
  | "request"
  | "returns"
  | "earnings";

/**
 * Browser-tab title for a staff page: "Register · Sabtou Hotels · sabtou".
 * Staff pages are private: nothing in them is for search engines.
 */
export async function staffPageMetadata(
  params: Promise<{ locale: string }>,
  page: StaffPage,
): Promise<Metadata> {
  const locale = asLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "hotelStaff.meta" });
  const site = (await getTranslations({ locale, namespace: "meta" }))("siteName");
  return {
    title: { absolute: `${t(page)} · ${t("section")} · ${site}` },
    robots: { index: false, follow: false },
  };
}
