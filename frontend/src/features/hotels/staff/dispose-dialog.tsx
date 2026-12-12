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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { daysUntil } from "@/lib/hotel";
import { cn } from "@/lib/utils";
import { DISPOSAL_METHODS, type DisposalMethod, type FoundItem } from "@/types/hotel";
import { useDisposeFoundItem } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";

/**
 * Ends an item's time in the register. The rules mirror the API's: identity
 * documents always go to the police, and before the deadline only the owner
 * may dispose of an item, with a reason.
 */
export function DisposeDialog({
  item,
  open,
  onOpenChange,
}: {
  item: FoundItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("hotelStaff.dispose");
  const te = useTranslations("hotelEnums.disposal");
  const locale = useLocale();
  const { hotelId } = useHotelContext();
  const dispose = useDisposeFoundItem(hotelId, item.id);
  const noteId = React.useId();
  const early = daysUntil(item.retention_until) > 0;
  const initialMethod: DisposalMethod = item.is_document ? "police" : "donated";
  const [method, setMethod] = React.useState<DisposalMethod>(initialMethod);
  const [note, setNote] = React.useState("");

  React.useEffect(() => {
    if (open) {
      setMethod(initialMethod);
      setNote("");
    }
  }, [open, initialMethod]);

  const noteOk = !early || note.trim().length > 0;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!noteOk || dispose.isPending) return;
    try {
      await dispose.mutateAsync({ method, note: note.trim() || null });
      onOpenChange(false);
    } catch {
      //  Reported by the mutation's toast.
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !dispose.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{t("title", { reference: item.reference })}</DialogTitle>
            <DialogDescription>
              {early
                ? t("earlyBody", { date: formatDate(item.retention_until, locale) })
                : t("body")}
            </DialogDescription>
          </DialogHeader>

          <div role="radiogroup" aria-label={t("method")} className="grid gap-2">
            {DISPOSAL_METHODS.map((value) => {
              const disabled = item.is_document && value !== "police";
              const selected = method === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => setMethod(value)}
                  className={cn(
                    "rounded-lg border p-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    selected ? "border-primary bg-primary/5" : "hover:bg-accent/50",
                  )}
                >
                  <span className="block text-body-sm font-medium">{te(value)}</span>
                  <span className="block text-caption text-muted-foreground">
                    {t(`hint.${value}`)}
                  </span>
                </button>
              );
            })}
          </div>
          {item.is_document ? (
            <p className="text-caption text-muted-foreground">{t("documentsToPolice")}</p>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor={noteId}>{early ? t("noteRequired") : t("note")}</Label>
            <Textarea
              id={noteId}
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("notePlaceholder")}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={dispose.isPending}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" variant="destructive" disabled={!noteOk || dispose.isPending}>
              {dispose.isPending ? <Spinner /> : null}
              {t("confirm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
