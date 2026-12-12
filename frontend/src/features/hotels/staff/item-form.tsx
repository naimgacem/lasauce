"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Spinner } from "@/components/feedback/loading";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { flattenCategories, useCategories } from "@/features/categories/hooks/use-categories";
import { AREA_ICON, ROOM_AREAS, toDateTimeLocal } from "@/lib/hotel";
import { cn } from "@/lib/utils";
import { HOTEL_AREAS, type FoundItem, type FoundItemPayload, type HotelArea } from "@/types/hotel";

const NO_CATEGORY = "none";
export const MAX_PHOTOS = 5;

function Optional() {
  const tc = useTranslations("common");
  return <span className="font-normal text-muted-foreground">({tc("optional")})</span>;
}

/** Choose up to five photos; previews from local object URLs, freed on unmount. */
export function PhotoPicker({
  files,
  onChange,
  max = MAX_PHOTOS,
  hint,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  hint?: string;
}) {
  const t = useTranslations("hotelStaff.form");
  const input = React.useRef<HTMLInputElement>(null);
  const previews = React.useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  React.useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {previews.map((url, i) => (
          <div key={url} className="relative h-20 w-20 overflow-hidden rounded-lg border">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(files.filter((_, j) => j !== i))}
              className="absolute end-1 top-1 rounded-full bg-background/90 p-0.5 shadow"
              aria-label={t("removePhoto")}
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        ))}
        {files.length < max ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-caption text-muted-foreground transition-colors hover:bg-accent/50"
          >
            <Camera className="h-5 w-5" aria-hidden />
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
          const picked = Array.from(e.target.files ?? []);
          onChange([...files, ...picked].slice(0, max));
          e.target.value = "";
        }}
      />
      <p className="text-caption text-muted-foreground">{hint ?? t("photosHint", { max })}</p>
    </div>
  );
}

export function ItemForm({
  initial,
  pending,
  withPhotos = false,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: FoundItem;
  pending: boolean;
  withPhotos?: boolean;
  submitLabel: string;
  onSubmit: (payload: FoundItemPayload, photos: File[]) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const t = useTranslations("hotelStaff.form");
  const te = useTranslations("hotelEnums.area");
  const { data: tree } = useCategories();
  const categories = React.useMemo(
    () => flattenCategories(tree).filter((c) => c.slug !== "pets"),
    [tree],
  );
  const [photos, setPhotos] = React.useState<File[]>([]);

  const schema = z.object({
    title: z.string().trim().min(2, t("titleError")).max(160),
    description: z.string().trim().max(3000).optional(),
    category_id: z.string().optional(),
    color: z.string().trim().max(80).optional(),
    brand: z.string().trim().max(120).optional(),
    found_area: z.enum(HOTEL_AREAS, { errorMap: () => ({ message: t("areaError") }) }),
    room_number: z.string().trim().max(16).optional(),
    location_detail: z.string().trim().max(300).optional(),
    found_at: z.string().min(1, t("foundAtError")),
    found_by_name: z.string().trim().max(120).optional(),
    storage_location: z.string().trim().max(120).optional(),
    is_document: z.boolean(),
    is_cash: z.boolean(),
    is_valuable: z.boolean(),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: initial?.title ?? "",
      description: initial?.description ?? "",
      category_id: initial?.category?.id ?? NO_CATEGORY,
      color: initial?.color ?? "",
      brand: initial?.brand ?? "",
      found_area: initial?.found_area,
      room_number: initial?.room_number ?? "",
      location_detail: initial?.location_detail ?? "",
      found_at: toDateTimeLocal(initial ? new Date(initial.found_at) : new Date()),
      found_by_name: initial?.found_by_name ?? "",
      storage_location: initial?.storage_location ?? "",
      is_document: initial?.is_document ?? false,
      is_cash: initial?.is_cash ?? false,
      is_valuable: initial?.is_valuable ?? false,
    },
  });
  const area = form.watch("found_area");
  const initialFoundAt = initial ? toDateTimeLocal(new Date(initial.found_at)) : null;

  async function submit(values: Values) {
    const blank = (v?: string) => (v && v.trim() ? v.trim() : null);
    //  An unchanged date is left out: resending it at minute precision would
    //  shift the stored time by the seconds the input cannot show.
    const foundAt =
      values.found_at === initialFoundAt ? undefined : new Date(values.found_at).toISOString();
    await onSubmit(
      {
        title: values.title.trim(),
        description: blank(values.description),
        category_id: values.category_id && values.category_id !== NO_CATEGORY ? values.category_id : null,
        color: blank(values.color),
        brand: blank(values.brand),
        found_area: values.found_area,
        room_number: ROOM_AREAS.includes(values.found_area) ? blank(values.room_number) : null,
        location_detail: blank(values.location_detail),
        found_at: foundAt,
        found_by_name: blank(values.found_by_name),
        storage_location: blank(values.storage_location),
        is_document: values.is_document,
        is_cash: values.is_cash,
        is_valuable: values.is_valuable,
      },
      photos,
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-6">
        {withPhotos ? (
          <section className="space-y-2">
            <h2 className="text-heading-4">{t("photos")}</h2>
            <PhotoPicker files={photos} onChange={setPhotos} />
          </section>
        ) : null}

        <section className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>{t("title")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("titlePlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t("category")} <Optional />
                </FormLabel>
                <Select value={field.value ?? NO_CATEGORY} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NO_CATEGORY}>{t("noCategory")}</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>{t("categoryHint")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t("color")} <Optional />
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="brand"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t("brand")} <Optional />
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>
                  {t("description")} <Optional />
                </FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder={t("descriptionPlaceholder")} {...field} />
                </FormControl>
                <FormDescription>{t("descriptionHint")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <FormField
          control={form.control}
          name="found_area"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("area")}</FormLabel>
              <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {HOTEL_AREAS.map((value: HotelArea) => {
                  const Icon = AREA_ICON[value];
                  const selected = field.value === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => field.onChange(value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border p-3 text-start text-body-sm transition-colors",
                        selected
                          ? "border-primary bg-primary/5 font-medium"
                          : "hover:bg-accent/50",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      {te(value)}
                    </button>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <section className="grid gap-4 sm:grid-cols-2">
          {area && ROOM_AREAS.includes(area) ? (
            <FormField
              control={form.control}
              name="room_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("roomNumber")}</FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" dir="ltr" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
          ) : null}
          <FormField
            control={form.control}
            name="location_detail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t("locationDetail")} <Optional />
                </FormLabel>
                <FormControl>
                  <Input placeholder={t("locationDetailPlaceholder")} {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="found_at"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("foundAt")}</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="found_by_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t("foundBy")} <Optional />
                </FormLabel>
                <FormControl>
                  <Input placeholder={t("foundByPlaceholder")} {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="storage_location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t("storage")} <Optional />
                </FormLabel>
                <FormControl>
                  <Input placeholder={t("storagePlaceholder")} {...field} />
                </FormControl>
              </FormItem>
            )}
          />
        </section>

        <section className="space-y-3 rounded-xl border p-4">
          {(["is_document", "is_cash", "is_valuable"] as const).map((name) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem className="flex items-start justify-between gap-4 space-y-0">
                  <div className="space-y-0.5">
                    <FormLabel>{t(`${name}`)}</FormLabel>
                    <FormDescription>{t(`${name}Hint`)}</FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
          ))}
        </section>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner /> : null}
            {submitLabel}
          </Button>
          {onCancel ? (
            <Button type="button" variant="ghost" onClick={onCancel}>
              {t("cancel")}
            </Button>
          ) : null}
        </div>
      </form>
    </Form>
  );
}
