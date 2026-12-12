"use client";

import * as React from "react";
import {
  ArrowLeft,
  Banknote,
  CalendarPlus,
  Camera,
  FileText,
  Gem,
  ImageOff,
  PackageX,
  Pencil,
  SearchX,
  Sparkles,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Spinner } from "@/components/feedback/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { flattenCategories, useCategories } from "@/features/categories/hooks/use-categories";
import { Link } from "@/i18n/navigation";
import { formatConfidence, formatDate, formatDateTime } from "@/lib/format";
import { AREA_ICON, daysUntil } from "@/lib/hotel";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ApiError } from "@/types/api";
import type { FoundItem, FoundItemPayload } from "@/types/hotel";
import {
  useAddFoundItemPhotos,
  useDeleteFoundItemPhoto,
  useFoundItem,
  useUpdateFoundItem,
} from "../hooks/use-hotel-staff";
import { ConfirmDialog } from "./confirm-dialog";
import { DisposeDialog } from "./dispose-dialog";
import { useHotelContext } from "./hotel-context";
import { ItemForm, MAX_PHOTOS } from "./item-form";
import { RetentionBadge } from "./register-view";
import { RetentionDialog } from "./retention-dialog";
import { ItemStatusBadge } from "./status-badge";

function Photos({ item, editable }: { item: FoundItem; editable: boolean }) {
  const t = useTranslations("hotelStaff.item");
  const { hotelId } = useHotelContext();
  const upload = useAddFoundItemPhotos(hotelId);
  const remove = useDeleteFoundItemPhoto(hotelId, item.id);
  const input = React.useRef<HTMLInputElement>(null);
  const [active, setActive] = React.useState(0);
  const [toDelete, setToDelete] = React.useState<string | null>(null);
  const remaining = MAX_PHOTOS - item.images.length;
  const current = item.images[Math.min(active, item.images.length - 1)];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-xl border bg-muted">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed, private, short-lived URL
          <img src={current.url} alt={item.title} className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="h-8 w-8" aria-hidden />
            <span className="text-body-sm">{t("noPhoto")}</span>
          </div>
        )}
        {upload.isPending ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60">
            <Spinner />
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {item.images.map((image, i) => (
          <div key={image.id} className="relative">
            <button
              type="button"
              onClick={() => setActive(i)}
              className={cn(
                "block h-16 w-16 overflow-hidden rounded-lg border-2",
                image.id === current?.id ? "border-primary" : "border-transparent",
              )}
              aria-label={t("showPhoto", { index: i + 1 })}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- signed, private, short-lived URL */}
              <img src={image.url} alt="" className="h-full w-full object-cover" />
            </button>
            {editable ? (
              <button
                type="button"
                onClick={() => setToDelete(image.id)}
                className="absolute -end-1.5 -top-1.5 rounded-full border bg-background p-0.5 shadow-sm"
                aria-label={t("deletePhoto")}
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            ) : null}
          </div>
        ))}
        {editable && remaining > 0 ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={upload.isPending}
            className="flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed text-caption text-muted-foreground transition-colors hover:bg-accent/50"
          >
            <Camera className="h-4 w-4" aria-hidden />
            {t("addPhoto")}
          </button>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []).slice(0, remaining);
          e.target.value = "";
          if (files.length > 0) upload.mutate({ itemId: item.id, files });
        }}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t("deletePhotoTitle")}
        description={t("deletePhotoBody")}
        confirmLabel={t("deletePhoto")}
        destructive
        pending={remove.isPending}
        onConfirm={async () => {
          if (toDelete) await remove.mutateAsync(toDelete);
          setActive(0);
        }}
      />
    </div>
  );
}

function Suggestions({ item, editable }: { item: FoundItem; editable: boolean }) {
  const t = useTranslations("hotelStaff.item");
  const locale = useLocale();
  const { hotelId } = useHotelContext();
  const update = useUpdateFoundItem(hotelId, item.id);
  const { data: tree } = useCategories();
  const bySlug = React.useMemo(
    () => new Map(flattenCategories(tree).map((c) => [c.slug, c])),
    [tree],
  );
  const thinking = item.processing_status === "pending" || item.processing_status === "embedding";
  const suggestions = item.category_suggestions.filter((s) => bySlug.has(s.slug));

  if (thinking) {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 p-4 text-body-sm text-muted-foreground">
          <Spinner />
          {t("aiThinking")}
        </CardContent>
      </Card>
    );
  }
  if (suggestions.length === 0) return null;
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="space-y-0.5">
          <p className="flex items-center gap-2 text-body-sm font-medium">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden />
            {t("aiTitle")}
          </p>
          <p className="text-caption text-muted-foreground">
            {suggestions[0].source === "image" ? t("aiFromPhoto") : t("aiFromText")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => {
            const category = bySlug.get(s.slug)!;
            const chosen = item.category?.id === category.id;
            return (
              <button
                key={s.slug}
                type="button"
                disabled={!editable || chosen || update.isPending}
                onClick={() => update.mutate({ category_id: category.id })}
                aria-pressed={chosen}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-body-sm transition-colors",
                  chosen ? "border-primary bg-primary/5 font-medium" : "enabled:hover:bg-accent/50",
                  "disabled:cursor-default",
                )}
              >
                {category.name}
                <span className="tabular-nums text-muted-foreground">
                  {formatConfidence(s.score, locale)}
                </span>
              </button>
            );
          })}
        </div>
        {editable ? <p className="text-caption text-muted-foreground">{t("aiApplyHint")}</p> : null}
      </CardContent>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-sm">{children}</dd>
    </div>
  );
}

function Details({ item }: { item: FoundItem }) {
  const t = useTranslations("hotelStaff.item");
  const te = useTranslations("hotelEnums");
  const locale = useLocale();
  const AreaIcon = AREA_ICON[item.found_area];
  const dash = (value: string | null) => value || "—";

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <Row label={t("category")}>{item.category?.name ?? t("noCategory")}</Row>
          <Row label={t("colorBrand")}>
            {[item.color, item.brand].filter(Boolean).join(" · ") || "—"}
          </Row>
          <Row label={t("where")}>
            <span className="inline-flex items-center gap-1.5">
              <AreaIcon className="h-4 w-4 text-muted-foreground" aria-hidden />
              {te(`area.${item.found_area}`)}
              {item.room_number ? (
                <>
                  {" · "}
                  {t("room")} <bdi>{item.room_number}</bdi>
                </>
              ) : null}
            </span>
            {item.location_detail ? (
              <span className="block text-muted-foreground">{item.location_detail}</span>
            ) : null}
          </Row>
          <Row label={t("foundAt")}>{formatDateTime(item.found_at, locale)}</Row>
          <Row label={t("foundBy")}>{dash(item.found_by_name)}</Row>
          <Row label={t("storage")}>{dash(item.storage_location)}</Row>
          <Row label={t("loggedAt")}>{formatDateTime(item.created_at, locale)}</Row>
          {item.status === "stored" || item.status === "reserved" ? (
            <Row label={t("keptUntil")}>
              <span className="inline-flex flex-wrap items-center gap-2">
                {formatDate(item.retention_until, locale)}
                <RetentionBadge item={item} />
              </span>
            </Row>
          ) : null}
        </dl>
        {item.is_document || item.is_cash || item.is_valuable ? (
          <div className="flex flex-wrap gap-2">
            {item.is_document ? (
              <Badge variant="outline" className="gap-1">
                <FileText className="h-3.5 w-3.5" aria-hidden />
                {t("document")}
              </Badge>
            ) : null}
            {item.is_cash ? (
              <Badge variant="outline" className="gap-1">
                <Banknote className="h-3.5 w-3.5" aria-hidden />
                {t("cash")}
              </Badge>
            ) : null}
            {item.is_valuable ? (
              <Badge variant="outline" className="gap-1">
                <Gem className="h-3.5 w-3.5" aria-hidden />
                {t("valuable")}
              </Badge>
            ) : null}
          </div>
        ) : null}
        {item.description ? (
          <div className="space-y-1">
            <p className="text-caption text-muted-foreground">{t("description")}</p>
            <p className="whitespace-pre-line text-body-sm">{item.description}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Outcome({ item }: { item: FoundItem }) {
  const t = useTranslations("hotelStaff.item");
  const te = useTranslations("hotelEnums.disposal");
  const locale = useLocale();
  if (item.status === "disposed" && item.disposal_method) {
    return (
      <Card className="border-dashed">
        <CardContent className="space-y-1 p-4 text-body-sm">
          <p className="font-medium">
            {t("disposedOn", {
              method: te(item.disposal_method),
              date: formatDate(item.disposed_at, locale),
            })}
          </p>
          {item.disposal_note ? (
            <p className="whitespace-pre-line text-muted-foreground">{item.disposal_note}</p>
          ) : null}
        </CardContent>
      </Card>
    );
  }
  if (item.status === "returned") {
    return (
      <Card className="border-dashed">
        <CardContent className="p-4 text-body-sm font-medium">
          {t("returnedOn", { date: formatDate(item.returned_at, locale) })}
        </CardContent>
      </Card>
    );
  }
  if (item.status === "reserved") {
    return (
      <Card className="border-dashed">
        <CardContent className="p-4 text-body-sm text-muted-foreground">{t("reservedBody")}</CardContent>
      </Card>
    );
  }
  return null;
}

export function ItemDetailView({ itemId }: { itemId: string }) {
  const t = useTranslations("hotelStaff.item");
  const { hotelId, isOwner, isSuspended } = useHotelContext();
  const { data: item, isPending, error, refetch } = useFoundItem(hotelId, itemId);
  const update = useUpdateFoundItem(hotelId, itemId);
  const [editing, setEditing] = React.useState(false);
  const [disposing, setDisposing] = React.useState(false);
  const [extending, setExtending] = React.useState(false);

  const back = (
    <Button asChild variant="ghost" size="sm" className="-ms-2">
      <Link href={ROUTES.staffRegister(hotelId)}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        {t("back")}
      </Link>
    </Button>
  );

  if (isPending) {
    return (
      <div className="space-y-6">
        {back}
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    );
  }
  if (error || !item) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <div className="space-y-6">
        {back}
        {missing ? (
          <EmptyState icon={SearchX} title={t("notFoundTitle")} description={t("notFoundBody")} />
        ) : (
          <ErrorState onRetry={() => refetch()} />
        )}
      </div>
    );
  }

  const open = item.status === "stored" || item.status === "reserved";
  const editable = open && !isSuspended;
  const canExtend = item.status === "stored" && !isSuspended;
  const canDispose =
    item.status === "stored" && !isSuspended && (isOwner || daysUntil(item.retention_until) <= 0);

  async function save(payload: FoundItemPayload) {
    try {
      await update.mutateAsync(payload);
      setEditing(false);
    } catch {
      //  Reported by the mutation's toast; stay in edit mode.
    }
  }

  return (
    <div className="space-y-6">
      {back}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-heading-1">{item.title}</h1>
            <ItemStatusBadge status={item.status} />
          </div>
          <p className="font-mono text-body-sm text-muted-foreground">
            <bdi>{item.reference}</bdi>
          </p>
        </div>
        {!editing ? (
          <div className="flex flex-wrap gap-2">
            {editable ? (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4" aria-hidden />
                {t("edit")}
              </Button>
            ) : null}
            {canExtend ? (
              <Button variant="outline" onClick={() => setExtending(true)}>
                <CalendarPlus className="h-4 w-4" aria-hidden />
                {t("extend")}
              </Button>
            ) : null}
            {canDispose ? (
              <Button variant="outline" onClick={() => setDisposing(true)}>
                <PackageX className="h-4 w-4" aria-hidden />
                {t("dispose")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-4">
          <Photos item={item} editable={editable && !editing} />
          {!editing ? <Suggestions item={item} editable={editable} /> : null}
        </div>
        <div className="space-y-4">
          <Outcome item={item} />
          {editing ? (
            <Card>
              <CardContent className="p-5">
                <ItemForm
                  initial={item}
                  pending={update.isPending}
                  submitLabel={t("save")}
                  onSubmit={save}
                  onCancel={() => setEditing(false)}
                />
              </CardContent>
            </Card>
          ) : (
            <Details item={item} />
          )}
        </div>
      </div>

      {canDispose ? (
        <DisposeDialog item={item} open={disposing} onOpenChange={setDisposing} />
      ) : null}
      {canExtend ? (
        <RetentionDialog item={item} open={extending} onOpenChange={setExtending} />
      ) : null}
    </div>
  );
}
