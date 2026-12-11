"use client";

import * as React from "react";
import { HandCoins, KeyRound, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Spinner } from "@/components/feedback/loading";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  flattenCategories,
  useCategories,
} from "@/features/categories/hooks/use-categories";
import { useSubmitClaim } from "@/features/claims/hooks/use-claims";
import { formatPrice } from "@/lib/format";
import type { Item } from "@/types/item";

/**
 * "Think this is yours?" — the claimant answers the reporter's verification
 * questions. Contact details are never exchanged here; that only happens if the
 * reporter approves.
 */
export function ClaimDialog({
  item,
  className,
}: {
  item: Item;
  /** Applied to the trigger button. */
  className?: string;
}) {
  const t = useTranslations("claims");
  const tc = useTranslations("common");
  const tr = useTranslations("reward");
  const locale = useLocale();
  const [open, setOpen] = React.useState(false);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [message, setMessage] = React.useState("");
  const [offerReward, setOfferReward] = React.useState(false);
  const submit = useSubmitClaim(item.id);

  // On a found report the claimant is the owner and may offer the reward. The
  // amount is the category's, the same for every claimant (uncategorised
  // reports use the "Other" rate, as the server does).
  const { data: categories } = useCategories();
  const otherRate = flattenCategories(categories).find((c) => c.slug === "other")?.reward_dzd;
  const categoryRate = item.category?.reward_dzd ?? otherRate;
  const foundRewardLabel = categoryRate ? formatPrice(categoryRate, "dzd", locale) : null;

  const questions = item.claim_questions ?? [];
  const allAnswered = questions.every((q) => (answers[q] ?? "").trim().length > 0);
  // With no questions the message carries the whole burden of proof.
  const canSubmit = questions.length > 0 ? allAnswered : message.trim().length > 0;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    try {
      await submit.mutateAsync({
        message: message.trim() || undefined,
        answers: questions.map((question) => ({
          question,
          answer: (answers[question] ?? "").trim(),
        })),
        offer_reward: item.type === "found" ? offerReward : undefined,
      });
    } catch {
      return; // the hook already explained why; keep what they typed
    }
    setOpen(false);
    setAnswers({});
    setMessage("");
    setOfferReward(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className={className}>
          <KeyRound className="h-4 w-4" />
          {item.type === "found" ? t("thisIsMine") : t("iFoundThis")}
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {item.type === "found" ? t("proveYours") : t("tellFound")}
          </DialogTitle>
          <DialogDescription>
            {questions.length > 0
              ? t("answerQuestionsBody")
              : t("describeOnlyRightPerson")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {questions.map((question, i) => (
            <div key={question} className="space-y-2">
              <Label htmlFor={`claim-q-${i}`}>{question}</Label>
              <Textarea
                id={`claim-q-${i}`}
                rows={2}
                required
                value={answers[question] ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [question]: e.target.value }))
                }
                placeholder={t("answerPlaceholder")}
              />
            </div>
          ))}

          <div className="space-y-2">
            <Label htmlFor="claim-message">
              {t("anythingElse")}{questions.length > 0 ? ` (${tc("optional")})` : ""}
            </Label>
            <Textarea
              id="claim-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("messageExamplePlaceholder")}
            />
          </div>

          {/* The reward. On a found report the owner may offer it, at the
              fixed amount; on a lost report it is the owner's own and public. */}
          {item.type === "found" && foundRewardLabel ? (
            <div className="flex items-start justify-between gap-4 rounded-xl border border-premium-ink/25 bg-premium-muted/60 p-3">
              <div className="min-w-0 space-y-1">
                <Label htmlFor="claim-offer-reward" className="flex items-center gap-2 text-premium-ink">
                  <HandCoins className="h-4 w-4 shrink-0" aria-hidden />
                  {tr("claimOfferLabel", { amount: foundRewardLabel })}
                </Label>
                <p className="text-caption text-muted-foreground">{tr("claimOfferHint")}</p>
              </div>
              <Switch
                id="claim-offer-reward"
                checked={offerReward}
                onCheckedChange={setOfferReward}
              />
            </div>
          ) : null}
          {item.type === "lost" && item.reward_dzd ? (
            <p className="flex items-start gap-2 rounded-xl border border-premium-ink/25 bg-premium-muted/60 p-3 text-caption text-premium-ink">
              <HandCoins className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {tr("claimLostNote", { amount: formatPrice(item.reward_dzd, "dzd", locale) })}
            </p>
          ) : null}

          <p className="flex items-start gap-2 rounded-xl border bg-muted/40 p-3 text-caption text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              {t("privacyNote")} {tr("noMoneyNote")}
            </span>
          </p>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submit.isPending}
            >
              {tc("cancel")}
            </Button>
            <Button type="submit" disabled={!canSubmit || submit.isPending}>
              {submit.isPending ? <Spinner /> : null}
              {t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
