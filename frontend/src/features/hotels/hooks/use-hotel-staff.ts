"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useSession } from "@/features/auth/hooks/use-session";
import { hotelStaffKeys } from "@/lib/query-keys";
import { api } from "@/services";
import type {
  DeclineReason,
  DisposePayload,
  FoundItem,
  FoundItemPatch,
  FoundItemPayload,
  FoundItemQuery,
  HotelApplyPayload,
  HotelUpdatePayload,
  RequestStatus,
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

// --- Inbox, returns and earnings ------------------------------------------------------

export function useHotelRequests(hotelId: string, query: { status?: RequestStatus; page?: number }) {
  return useQuery({
    queryKey: hotelStaffKeys.requests(hotelId, query),
    queryFn: () => api.hotelStaff.requests(hotelId, query),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

export function useHotelRequest(hotelId: string, requestId: string) {
  return useQuery({
    queryKey: hotelStaffKeys.request(hotelId, requestId),
    queryFn: () => api.hotelStaff.request(hotelId, requestId),
    //  Candidates arrive from the worker a few seconds after a request or a rematch.
    refetchInterval: (query) => {
      const data = query.state.data;
      const open = data && (data.status === "open" || data.status === "waiting");
      return open && ["pending", "embedding"].includes(data.processing_status) ? 2500 : false;
    },
  });
}

type RequestAction =
  | { kind: "approve"; itemId: string }
  | { kind: "wait" }
  | { kind: "decline"; reason: DeclineReason; note?: string }
  | { kind: "rematch" }
  | { kind: "dismiss"; candidateId: string };

export function useRequestAction(hotelId: string, requestId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const queryClient = useQueryClient();
  const invalidate = useHotelInvalidator(hotelId);
  return useMutation({
    mutationFn: (action: RequestAction) => {
      const s = api.hotelStaff;
      switch (action.kind) {
        case "approve":
          return s.approve(hotelId, requestId, action.itemId);
        case "wait":
          return s.wait(hotelId, requestId);
        case "decline":
          return s.decline(hotelId, requestId, action.reason, action.note);
        case "rematch":
          return s.rematch(hotelId, requestId);
        case "dismiss":
          return s.dismiss(hotelId, requestId, action.candidateId);
      }
    },
    onSuccess: (data, action) => {
      queryClient.setQueryData(hotelStaffKeys.request(hotelId, requestId), data);
      invalidate();
      const key = {
        approve: "requestApproved",
        wait: "requestWaiting",
        decline: "requestDeclined",
        rematch: "rematchStarted",
        dismiss: "candidateDismissed",
      } as const;
      toast.success(t(key[action.kind]));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useHotelReturns(hotelId: string, status?: string) {
  return useQuery({
    queryKey: hotelStaffKeys.returns(hotelId, status),
    queryFn: () => api.hotelStaff.returns(hotelId, status),
    refetchInterval: 30_000,
  });
}

export function useVerifyPickup(hotelId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const invalidate = useHotelInvalidator(hotelId);
  return useMutation({
    mutationFn: (vars: {
      returnId: string;
      code: string;
      collected_by_name?: string | null;
      id_checked: boolean;
    }) => {
      const { returnId, ...payload } = vars;
      return api.hotelStaff.verifyPickup(hotelId, returnId, payload);
    },
    onSuccess: () => {
      invalidate();
      toast.success(t("pickupDone"));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useHandover(hotelId: string) {
  const t = useTranslations("hotelStaff.toasts");
  const invalidate = useHotelInvalidator(hotelId);
  return useMutation({
    mutationFn: (returnId: string) => api.hotelStaff.handover(hotelId, returnId),
    onSuccess: () => {
      invalidate();
      toast.success(t("handedOver"));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useEarnings(hotelId: string, enabled = true) {
  return useQuery({
    queryKey: hotelStaffKeys.earnings(hotelId),
    queryFn: () => api.hotelStaff.earnings(hotelId),
    enabled,
  });
}
