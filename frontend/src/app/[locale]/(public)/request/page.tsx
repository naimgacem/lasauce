import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { GuestRequestView } from "@/features/hotels/guest/guest-request-view";
import { asLocale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = asLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "hotels.guest" });
  //  A private page: the link's token lives in the #fragment, never sent here.
  return { title: t("pageTitle"), robots: { index: false, follow: false } };
}

export default function GuestRequestPage() {
  return (
    <div className="container max-w-4xl py-8 md:py-12">
      <GuestRequestView />
    </div>
  );
}
