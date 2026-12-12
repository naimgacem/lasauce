"use client";

import * as React from "react";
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";
import { todayInAlgiers } from "@/lib/hotel";
import type { FoundItem } from "@/types/hotel";
import { useExtendRetention } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";

/** The longest an item may stay in the register, counted from the day it was found. */
const RETENTION_MAX_DAYS = 365;

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Moves an item's deadline later, up to a year after it was found. */
export function RetentionDialog({
  item,
  open,
  onOpenChange,
}: {
  item: FoundItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("hotelStaff.retention");
  const locale = useLocale();
  const { hotelId } = useHotelContext();
  const extend = useExtendRetention(hotelId, item.id);
  const fieldId = React.useId();

  const min = addDays(item.retention_until, 1);
  const max = addDays(todayInAlgiers(new Date(item.found_at)), RETENTION_MAX_DAYS);
  const proposed = addDays(item.retention_until, 30);
  const initial = proposed > max ? max : proposed;
  const [until, setUntil] = React.useState(initial);

  React.useEffect(() => {
    if (open) setUntil(initial);
  }, [open, initial]);

  const canExtend = min <= max;
  const valid = canExtend && until >= min && until <= max;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || extend.isPending) return;
    try {
      await extend.mutateAsync(until);
      onOpenChange(false);
    } catch {
      //  Reported by the mutation's toast.
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !extend.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>
              {canExtend
                ? t("body", {
                    current: formatDate(item.retention_until, locale),
                    max: formatDate(max, locale),
                  })
                : t("atMaximum")}
            </DialogDescription>
          </DialogHeader>
          {canExtend ? (
            <div className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                {[30, 60, 90].map((days) => {
                  const value = addDays(item.retention_until, days);
                  return (
                    <Button
                      key={days}
                      type="button"
                      size="sm"
                      variant={until === value ? "default" : "outline"}
                      disabled={value > max}
                      onClick={() => setUntil(value)}
                    >
                      {t("plusDays", { count: days })}
                    </Button>
                  );
                })}
              </div>
              <div className="grid gap-2">
                <Label htmlFor={fieldId}>{t("newDate")}</Label>
                <Input
                  id={fieldId}
                  type="date"
                  min={min}
                  max={max}
                  value={until}
                  onChange={(e) => setUntil(e.target.value)}
                />
              </div>
            </div>
          ) : null}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={extend.isPending}
            >
              {t("cancel")}
            </Button>
            {canExtend ? (
              <Button type="submit" disabled={!valid || extend.isPending}>
                {extend.isPending ? <Spinner /> : null}
                {t("confirm")}
              </Button>
            ) : null}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
