"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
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

export function useAdminHotelReturns(status?: string) {
  return useQuery({
    queryKey: adminKeys.hotelReturns(status),
    queryFn: () => api.admin.hotelReturns(status),
  });
}

export function useAdvanceReturn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (returnId: string) => api.admin.advanceReturn(returnId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.all }),
    onError: (error) => toast.error(error.message),
  });
}

export function useAdminHotelEarnings(hotelId: string) {
  return useQuery({
    queryKey: adminKeys.hotelEarnings(hotelId),
    queryFn: () => api.admin.hotelEarnings(hotelId),
  });
}

export function useRecordPayout(hotelId: string) {
  const t = useTranslations("admin.hotels.toasts");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { method: string; reference: string }) =>
      api.admin.recordPayout(hotelId, vars.method, vars.reference),
    onSuccess: (data) => {
      queryClient.setQueryData(adminKeys.hotelEarnings(hotelId), data);
      toast.success(t("payoutRecorded"));
    },
    onError: (error) => toast.error(error.message),
  });
}
