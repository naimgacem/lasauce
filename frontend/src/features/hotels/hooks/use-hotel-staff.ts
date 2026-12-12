"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useSession } from "@/features/auth/hooks/use-session";
import { hotelStaffKeys } from "@/lib/query-keys";
import { api } from "@/services";
import type {
  DisposePayload,
  FoundItem,
  FoundItemPatch,
  FoundItemPayload,
  FoundItemQuery,
  HotelApplyPayload,
  HotelUpdatePayload,
} from "@/types/hotel";

/** The hotels the signed-in user belongs to (empty for most people). */
export function useMyHotels() {
  const { isAuthed } = useSession();
  return useQuery({
    queryKey: hotelStaffKeys.mine(),
    queryFn: () => api.hotelStaff.mine(),
    enabled: isAuthed,
    staleTime: 60_000,
  });
}

export function useApplyHotel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: HotelApplyPayload) => api.hotelStaff.apply(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: hotelStaffKeys.mine() }),
    onError: (error) => toast.error(error.message),
  });
}

function useHotelInvalidator(hotelId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: hotelStaffKeys.hotel(hotelId) });
    void queryClient.invalidateQueries({ queryKey: hotelStaffKeys.mine() });
  };
}

export function useStaffHotel(hotelId: string) {
  return useQuery({
    queryKey: hotelStaffKeys.detail(hotelId),
    queryFn: () => api.hotelStaff.get(hotelId),
  });
}

export function useUpdateHotel(hotelId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const invalidate = useHotelInvalidator(hotelId);
  return useMutation({
    mutationFn: (patch: HotelUpdatePayload) => api.hotelStaff.update(hotelId, patch),
    onSuccess: () => {
      invalidate();
      toast.success(t("settingsSaved"));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useHotelOverview(hotelId: string) {
  return useQuery({
    queryKey: hotelStaffKeys.overview(hotelId),
    queryFn: () => api.hotelStaff.overview(hotelId),
  });
}

export function useHotelMembers(hotelId: string) {
  return useQuery({
    queryKey: hotelStaffKeys.members(hotelId),
    queryFn: () => api.hotelStaff.members(hotelId),
  });
}

export function useAddMember(hotelId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const invalidate = useHotelInvalidator(hotelId);
  return useMutation({
    mutationFn: (email: string) => api.hotelStaff.addMember(hotelId, email),
    onSuccess: (member) => {
      invalidate();
      toast.success(t("memberAdded", { name: member.full_name }));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useRemoveMember(hotelId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const invalidate = useHotelInvalidator(hotelId);
  return useMutation({
    mutationFn: (userId: string) => api.hotelStaff.removeMember(hotelId, userId),
    onSuccess: () => {
      invalidate();
      toast.success(t("memberRemoved"));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useRegister(hotelId: string, query: FoundItemQuery) {
  return useQuery({
    queryKey: hotelStaffKeys.items(hotelId, query),
    queryFn: () => api.hotelStaff.items(hotelId, query),
    placeholderData: keepPreviousData,
  });
}

const PROCESSING: FoundItem["processing_status"][] = ["pending", "embedding"];

export function useFoundItem(hotelId: string, itemId: string) {
  return useQuery({
    queryKey: hotelStaffKeys.item(hotelId, itemId),
    queryFn: () => api.hotelStaff.item(hotelId, itemId),
    //  The AI's category suggestion arrives a few seconds after logging.
    refetchInterval: (query) =>
      query.state.data && PROCESSING.includes(query.state.data.processing_status) ? 2500 : false,
  });
}

/** Writes the fresh item into the cache and refreshes the lists around it. */
function useItemWriter(hotelId: string) {
  const queryClient = useQueryClient();
  const invalidate = useHotelInvalidator(hotelId);
  return (item: FoundItem) => {
    queryClient.setQueryData(hotelStaffKeys.item(hotelId, item.id), item);
    invalidate();
  };
}

export function useCreateFoundItem(hotelId: string) {
  const write = useItemWriter(hotelId);
  return useMutation({
    mutationFn: (payload: FoundItemPayload) => api.hotelStaff.createItem(hotelId, payload),
    onSuccess: write,
    onError: (error) => toast.error(error.message),
  });
}

export function useUpdateFoundItem(hotelId: string, itemId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const write = useItemWriter(hotelId);
  return useMutation({
    mutationFn: (patch: FoundItemPatch) => api.hotelStaff.updateItem(hotelId, itemId, patch),
    onSuccess: (item) => {
      write(item);
      toast.success(t("itemSaved"));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useAddFoundItemPhotos(hotelId: string) {
  const write = useItemWriter(hotelId);
  return useMutation({
    mutationFn: ({ itemId, files }: { itemId: string; files: File[] }) =>
      api.hotelStaff.addImages(hotelId, itemId, files),
    onSuccess: write,
    onError: (error) => toast.error(error.message),
  });
}

export function useDeleteFoundItemPhoto(hotelId: string, itemId: string) {
  const write = useItemWriter(hotelId);
  return useMutation({
    mutationFn: (imageId: string) => api.hotelStaff.deleteImage(hotelId, itemId, imageId),
    onSuccess: write,
    onError: (error) => toast.error(error.message),
  });
}

export function useDisposeFoundItem(hotelId: string, itemId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const write = useItemWriter(hotelId);
  return useMutation({
    mutationFn: (payload: DisposePayload) => api.hotelStaff.dispose(hotelId, itemId, payload),
    onSuccess: (item) => {
      write(item);
      toast.success(t("itemDisposed"));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useExtendRetention(hotelId: string, itemId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const write = useItemWriter(hotelId);
  return useMutation({
    mutationFn: (until: string) => api.hotelStaff.extendRetention(hotelId, itemId, until),
    onSuccess: (item) => {
      write(item);
      toast.success(t("retentionExtended"));
    },
    onError: (error) => toast.error(error.message),
  });
}
