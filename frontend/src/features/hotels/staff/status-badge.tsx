"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { FoundItemStatus, HotelStatus } from "@/types/hotel";

const HOTEL_VARIANT = {
  pending: "processing-soft",
  verified: "found-soft",
  suspended: "destructive-soft",
} as const satisfies Record<HotelStatus, string>;

export function HotelStatusBadge({ status }: { status: HotelStatus }) {
  const t = useTranslations("hotelEnums.hotelStatus");
  return <Badge variant={HOTEL_VARIANT[status]}>{t(status)}</Badge>;
}

const ITEM_VARIANT = {
  stored: "secondary",
  reserved: "processing-soft",
  returned: "found-soft",
  disposed: "outline",
} as const satisfies Record<FoundItemStatus, string>;

export function ItemStatusBadge({ status }: { status: FoundItemStatus }) {
  const t = useTranslations("hotelEnums.itemStatus");
  return <Badge variant={ITEM_VARIANT[status]}>{t(status)}</Badge>;
}
