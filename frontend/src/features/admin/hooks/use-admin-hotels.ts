"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { adminKeys } from "@/lib/query-keys";
import { api } from "@/services";
import type { AdminHotelQuery } from "@/types/admin";
import { useAdminMutation } from "./use-admin-mutation";

export function useAdminHotels(query: AdminHotelQuery) {
  return useQuery({
    queryKey: adminKeys.hotels(query),
    queryFn: () => api.admin.hotels(query),
    placeholderData: keepPreviousData,
  });
}

export function useAdminHotel(id: string) {
  return useQuery({ queryKey: adminKeys.hotel(id), queryFn: () => api.admin.hotel(id) });
}

/** Verify, suspend, reinstate — each audited server-side. */
export function useHotelDecisions(id: string) {
  const t = useTranslations("admin.hotels.toasts");
  const detailKey = () => adminKeys.hotel(id);
  const verify = useAdminMutation({
    mutationFn: (reason?: string) => api.admin.verifyHotel(id, reason),
    detailKey,
    successMessage: t("verified"),
  });
  const suspend = useAdminMutation({
    mutationFn: (reason: string) => api.admin.suspendHotel(id, reason),
    detailKey,
    successMessage: t("suspended"),
  });
  const reinstate = useAdminMutation({
    mutationFn: (reason?: string) => api.admin.reinstateHotel(id, reason),
    detailKey,
    successMessage: t("reinstated"),
  });
  return { verify, suspend, reinstate };
}
