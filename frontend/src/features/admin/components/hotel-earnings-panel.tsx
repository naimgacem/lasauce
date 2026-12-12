"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Spinner } from "@/components/feedback/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatPrice } from "@/lib/format";
import { useAdminHotelEarnings, useRecordPayout } from "../hooks/use-admin-hotels";

/** The hotel's earned shares and a form to record the transfer that pays them. */
export function HotelEarningsPanel({ hotelId }: { hotelId: string }) {
  const t = useTranslations("admin.hotels");
  const tm = useTranslations("hotelEnums.money");
  const locale = useLocale();
  const { data } = useAdminHotelEarnings(hotelId);
  const payout = useRecordPayout(hotelId);
  const [method, setMethod] = React.useState("ccp");
  const [reference, setReference] = React.useState("");
  if (!data) return null;
  const money = (n: number) => formatPrice(n, "dzd", locale);
  return (
    <div className="space-y-3 rounded-xl border p-4">
      <p className="font-medium">{t("earningsTitle")}</p>
      <dl className="grid grid-cols-3 gap-2 text-body-sm">
        <div>
          <dt className="text-caption text-muted-foreground">{t("earned")}</dt>
          <dd>{money(data.earned_total)}</dd>
        </div>
        <div>
          <dt className="text-caption text-muted-foreground">{t("paidOut")}</dt>
          <dd>{money(data.paid_out_total)}</dd>
        </div>
        <div>
          <dt className="text-caption text-muted-foreground">{t("balance")}</dt>
          <dd className="font-semibold">{money(data.balance)}</dd>
        </div>
      </dl>
      {data.balance > 0 ? (
        <div className="flex flex-wrap items-end gap-2">
          <Select value={method} onValueChange={setMethod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["ccp", "baridimob", "bank_transfer"] as const).map((m) => (
                <SelectItem key={m} value={m}>
                  {tm(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            className="w-48"
            placeholder={t("payoutReference")}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
          <Button
            disabled={reference.trim().length < 2 || payout.isPending}
            onClick={() => payout.mutate({ method, reference: reference.trim() }, { onSuccess: () => setReference("") })}
          >
            {payout.isPending ? <Spinner /> : null}
            {t("recordPayout", { amount: money(data.balance) })}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
