"use client";

import {
  CalendarCheck,
  Camera,
  CircleAlert,
  CircleMinus,
  ScanSearch,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { formatConfidence, formatDate } from "@/lib/format";
import type { ClaimEvidence } from "@/types/claim";

const STRENGTH = {
  strong: { key: "strengthStrong", variant: "found-soft" },
  medium: { key: "strengthMedium", variant: "processing-soft" },
  weak: { key: "strengthWeak", variant: "outline" },
} as const;

/**
 * What the reviewer sees in place of the reward: the facts Sabtou can vouch
 * for. Each line is one fact, so the strength chip is never a black box —
 * whoever reads it can see what put a claim at the top of the queue.
 */
export function ClaimEvidenceBlock({ evidence }: { evidence: ClaimEvidence }) {
  const t = useTranslations("reward");
  const locale = useLocale();
  const strength = STRENGTH[evidence.strength];
  const linked = evidence.linked_report;

  return (
    <div className="space-y-2.5 rounded-xl border p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-caption font-medium text-muted-foreground">
          {t("evidenceTitle")}
        </p>
        <Badge variant={strength.variant}>{t(strength.key)}</Badge>
      </div>

      <ul className="space-y-1.5 text-body-sm">
        {linked ? (
          <>
            <Fact icon={ScanSearch}>
              {t("linkedMatch", { percent: formatConfidence(linked.confidence, locale) })}
            </Fact>
            <Fact icon={linked.posted_before ? CalendarCheck : CircleAlert} warn={!linked.posted_before}>
              {t(linked.posted_before ? "postedBefore" : "postedAfter", {
                date: formatDate(linked.posted_at, locale),
              })}
            </Fact>
            {linked.photo_similarity != null ? (
              <Fact icon={Camera}>
                {t("photoSimilarity", {
                  percent: formatConfidence(linked.photo_similarity, locale),
                })}
              </Fact>
            ) : null}
          </>
        ) : (
          <Fact icon={CircleMinus} muted>
            {t("noLinked")}
          </Fact>
        )}
        <Fact icon={UserRound} muted>
          {t("memberSince", { date: formatDate(evidence.account_created_at, locale) })}
        </Fact>
        {evidence.rejected_claims > 0 ? (
          <Fact icon={CircleAlert} warn>
            {t("rejectedClaims", { count: evidence.rejected_claims })}
          </Fact>
        ) : null}
        {evidence.unpaid_rewards > 0 ? (
          <Fact icon={ShieldAlert} danger>
            {t("unpaidRewards", { count: evidence.unpaid_rewards })}
          </Fact>
        ) : null}
      </ul>
    </div>
  );
}

function Fact({
  icon: Icon,
  children,
  muted,
  warn,
  danger,
}: {
  icon: typeof ScanSearch;
  children: React.ReactNode;
  muted?: boolean;
  warn?: boolean;
  danger?: boolean;
}) {
  const tone = danger
    ? "text-destructive"
    : warn
      ? "text-processing"
      : muted
        ? "text-muted-foreground"
        : "text-found";
  return (
    <li className="flex items-start gap-2">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} aria-hidden />
      <span className={danger ? "text-destructive" : undefined}>{children}</span>
    </li>
  );
}
