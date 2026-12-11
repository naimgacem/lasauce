"use client";

import { CheckCircle2, Clock, HandCoins, ShieldAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Spinner } from "@/components/feedback/loading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useConfirmReturn,
  useSettleReward,
} from "@/features/claims/hooks/use-claims";
import { formatPrice, formatRelative } from "@/lib/format";
import type { Claim } from "@/types/claim";

const CHECKS = ["check1", "check2", "check3"] as const;

/**
 * After approval: the handover, seen from either side.
 *
 * The order on screen is the order of the rule: proof first, then the object,
 * then the reward. Only the owner can say the object is back (only they know it
 * is theirs); only the finder can say the reward was paid. Sabtou never touches
 * the money, so these two confirmations are the whole record, and an "unpaid"
 * report is what warns the next finder who deals with the same owner.
 */
export function HandoverPanel({ claim, itemId }: { claim: Claim; itemId: string }) {
  const t = useTranslations("reward");
  const locale = useLocale();
  const confirmReturn = useConfirmReturn(itemId);
  const settle = useSettleReward(itemId);

  const role = claim.viewer_role;
  const amount = claim.reward_dzd ? formatPrice(claim.reward_dzd, "dzd", locale) : null;
  const busy = confirmReturn.isPending || settle.isPending;

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h3 className="text-heading-4">{t("handoverTitle")}</h3>

        <ul className="space-y-2 text-body-sm text-foreground/85">
          {CHECKS.map((key) => (
            <li key={key} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-found" aria-hidden />
              {t(key)}
            </li>
          ))}
        </ul>

        <p className="flex items-start gap-2 rounded-xl border border-premium-ink/25 bg-premium-muted/60 p-3 text-body-sm">
          <HandCoins className="mt-0.5 h-4 w-4 shrink-0 text-premium-ink" aria-hidden />
          {amount ? t("rewardLine", { amount }) : t("noReward")}
        </p>

        {/* 1. The object. */}
        {claim.returned_at ? (
          <p className="flex items-center gap-2 text-body-sm font-medium text-found">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            {t("returnedOn", { relative: formatRelative(claim.returned_at, locale) })}
          </p>
        ) : role === "owner" ? (
          <Button
            size="sm"
            onClick={() => confirmReturn.mutate(claim.id)}
            disabled={busy}
          >
            {confirmReturn.isPending ? <Spinner /> : <CheckCircle2 className="h-4 w-4" />}
            {t("confirmReturn")}
          </Button>
        ) : (
          <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
            <Clock className="h-4 w-4 shrink-0" aria-hidden />
            {t("waitingReturn")}
          </p>
        )}

        {/* 2. The reward, only ever after the object. */}
        {amount ? (
          claim.reward_status === "paid" ? (
            <p className="flex items-center gap-2 text-body-sm font-medium text-found">
              <HandCoins className="h-4 w-4 shrink-0" aria-hidden />
              {role === "finder" ? t("paidDone") : t("paidDoneOwner")}
            </p>
          ) : role === "finder" ? (
            <div className="space-y-2 border-t pt-4">
              <p className="text-body-sm text-muted-foreground">
                {claim.reward_status === "unpaid" ? t("unpaidFinder") : t("askFinder")}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => settle.mutate({ claimId: claim.id, received: true })}
                  disabled={busy}
                >
                  {settle.isPending ? <Spinner /> : <HandCoins className="h-4 w-4" />}
                  {t("received")}
                </Button>
                {claim.reward_status !== "unpaid" ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => settle.mutate({ claimId: claim.id, received: false })}
                    disabled={busy}
                  >
                    {t("notPaid")}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : role === "owner" ? (
            claim.reward_status === "unpaid" ? (
              <p className="flex items-start gap-2 text-body-sm text-destructive">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {t("unpaidOwner")}
              </p>
            ) : (
              <p className="text-body-sm text-muted-foreground">
                {t("payReminder", { amount })}
              </p>
            )
          ) : null
        ) : null}
      </CardContent>
    </Card>
  );
}
