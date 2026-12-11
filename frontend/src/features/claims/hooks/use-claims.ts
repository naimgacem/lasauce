"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { isMoneyOffer } from "@/features/items/hooks/use-items";
import { claimKeys, itemKeys, notificationKeys } from "@/lib/query-keys";
import { api } from "@/services";
import type { CreateClaimPayload } from "@/types/claim";

/** Claims on an item I reported. Owner-only server-side; 403 for anyone else. */
export function useItemClaims(itemId: string, enabled: boolean) {
  return useQuery({
    queryKey: claimKeys.forItem(itemId),
    queryFn: () => api.claims.forItem(itemId),
    enabled: enabled && Boolean(itemId),
  });
}

/** Claims I have submitted on other people's items. */
export function useMyClaims(enabled = true) {
  return useQuery({
    queryKey: claimKeys.mine(),
    queryFn: () => api.claims.mine(),
    enabled,
  });
}

/** Invalidate everything a claim transition can affect. */
function useClaimInvalidator() {
  const queryClient = useQueryClient();
  return (itemId?: string) => {
    queryClient.invalidateQueries({ queryKey: claimKeys.all });
    queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    if (itemId) {
      queryClient.invalidateQueries({ queryKey: itemKeys.detail(itemId) });
      queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    }
  };
}

export function useSubmitClaim(itemId: string) {
  const invalidate = useClaimInvalidator();
  const tr = useTranslations("reward");

  return useMutation({
    mutationFn: (payload: CreateClaimPayload) => api.claims.submit(itemId, payload),
    onSuccess: () => {
      invalidate(itemId);
      toast.success("Claim sent", {
        description:
          "The reporter will review your answers. We'll notify you either way.",
      });
    },
    // Money offers are refused so the fixed reward can't be outbid: explain
    // that in the user's language rather than echo the English message.
    onError: (error) =>
      toast.error(isMoneyOffer(error) ? tr("moneyOfferError") : error.message),
  });
}

export function useApproveClaim(itemId: string) {
  const invalidate = useClaimInvalidator();

  return useMutation({
    mutationFn: (claimId: string) => api.claims.approve(claimId),
    onSuccess: () => {
      invalidate(itemId);
      toast.success("Claim approved", {
        description: "Contact details are now shared with both of you.",
      });
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useRejectClaim(itemId: string) {
  const invalidate = useClaimInvalidator();

  return useMutation({
    mutationFn: (claimId: string) => api.claims.reject(claimId),
    onSuccess: () => {
      invalidate(itemId);
      toast.success("Claim rejected.");
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useWithdrawClaim(itemId: string) {
  const invalidate = useClaimInvalidator();

  return useMutation({
    mutationFn: (claimId: string) => api.claims.withdraw(claimId),
    onSuccess: () => {
      invalidate(itemId);
      toast.success("Claim withdrawn.");
    },
    onError: (error) => toast.error(error.message),
  });
}

/** Owner of the object: it is back with me. The server closes the report. */
export function useConfirmReturn(itemId: string) {
  const invalidate = useClaimInvalidator();
  const tr = useTranslations("reward");

  return useMutation({
    mutationFn: (claimId: string) => api.claims.confirmReturn(claimId),
    onSuccess: () => {
      invalidate(itemId);
      toast.success(tr("returnedToast"));
    },
    onError: (error) => toast.error(error.message),
  });
}

/** Finder: the promised reward was received, or was not paid. */
export function useSettleReward(itemId: string) {
  const invalidate = useClaimInvalidator();
  const tr = useTranslations("reward");

  return useMutation({
    mutationFn: ({ claimId, received }: { claimId: string; received: boolean }) =>
      api.claims.settleReward(claimId, received),
    onSuccess: (_claim, { received }) => {
      invalidate(itemId);
      toast.success(received ? tr("paidToast") : tr("unpaidToast"));
    },
    onError: (error) => toast.error(error.message),
  });
}
