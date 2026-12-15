"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, ExternalLink, Lock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Spinner } from "@/components/feedback/loading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { flattenCategories, useCategories } from "@/features/categories/hooks/use-categories";
import { PhotoPicker } from "@/features/hotels/staff/item-form";
import { rememberRequest } from "@/features/hotels/guest/use-guest-request";
import { AREA_ICON, ROOM_AREAS, todayInAlgiers } from "@/lib/hotel";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { api } from "@/services";
import { HOTEL_AREAS, type HotelArea, type RequestCreated } from "@/types/hotel";

const PHONE = /^\+?[0-9 ()-]{6,32}$/;
//  ID card or passport number, as the API accepts it.
const ID_NUMBER = /^[A-Za-z0-9 -]{5,32}$/;
const NONE = "none";
const MAX_NIGHTS = 90;

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-3 text-heading-4">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-caption font-semibold text-primary-foreground">
          {step}
        </span>
        {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Sent({ created, hotelName }: { created: RequestCreated; hotelName: string }) {
  const t = useTranslations("hotels.form");
  const locale = useLocale();
  const [copied, setCopied] = React.useState(false);
  const link = `${window.location.origin}/${locale}${ROUTES.guestRequest}#t=${created.token}`;
  return (
    <Card>
      <CardContent className="space-y-5 p-6 text-center sm:p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-found-muted text-found">
          <Check className="h-6 w-6" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="text-heading-2">{t("sentTitle")}</h2>
          <p className="text-body-sm text-muted-foreground">{t("sentBody", { hotel: hotelName })}</p>
        </div>
        <p className="text-body-sm">
          {t("reference")}{" "}
          <bdi className="font-mono font-semibold">{created.reference}</bdi>
        </p>
        <div className="space-y-2 rounded-xl border bg-muted/40 p-4 text-start">
          <p className="flex items-center gap-2 text-body-sm font-medium">
            <Lock className="h-4 w-4" aria-hidden />
            {t("linkTitle")}
          </p>
          <p className="break-all font-mono text-caption text-muted-foreground" dir="ltr">
            {link}
          </p>
          <p className="text-caption text-muted-foreground">{t("linkHint")}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              toast.success(t("copied"));
            }}
          >
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {t("copy")}
          </Button>
          <Button asChild>
            <a href={link}>
              <ExternalLink className="h-4 w-4" aria-hidden />
              {t("open")}
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function RequestForm({ slug, hotelName }: { slug: string; hotelName: string }) {
  const t = useTranslations("hotels.form");
  const te = useTranslations("hotelEnums.area");
  const locale = useLocale() as "fr" | "ar" | "en";
  const { data: tree } = useCategories();
  const categories = React.useMemo(
    () => flattenCategories(tree).filter((c) => c.slug !== "pets"),
    [tree],
  );
  const [photos, setPhotos] = React.useState<File[]>([]);
  const [created, setCreated] = React.useState<RequestCreated | null>(null);
  const [sending, setSending] = React.useState(false);
  const today = todayInAlgiers();

  const schema = z
    .object({
      check_in: z.string().min(1, t("required")),
      check_out: z.string().min(1, t("required")),
      room_number: z.string().trim().max(16).optional(),
      booking_name: z.string().trim().min(2, t("required")).max(120),
      booking_reference: z.string().trim().max(64).optional(),
      area: z.string().optional(),
      area_detail: z.string().trim().max(300).optional(),
      noticed_on: z.string().optional(),
      title: z.string().trim().min(2, t("required")).max(160),
      description: z.string().trim().min(5, t("descriptionError")).max(3000),
      category_id: z.string().optional(),
      color: z.string().trim().max(80).optional(),
      brand: z.string().trim().max(120).optional(),
      secret_detail: z.string().trim().min(3, t("secretError")).max(1000),
      id_number: z.string().trim().regex(ID_NUMBER, t("idError")),
      guest_email: z.string().trim().email(t("emailError")),
      guest_phone: z.string().trim().regex(PHONE, t("phoneError")),
      website: z.string().optional(),
    })
    .superRefine((v, ctx) => {
      if (v.check_in && v.check_in > today) {
        ctx.addIssue({ code: "custom", path: ["check_in"], message: t("checkInFuture") });
      }
      if (v.check_in && v.check_out && v.check_out < v.check_in) {
        ctx.addIssue({ code: "custom", path: ["check_out"], message: t("checkOutBefore") });
      }
      if (v.check_in && v.check_out) {
        const nights = (Date.parse(v.check_out) - Date.parse(v.check_in)) / 86_400_000;
        if (nights > MAX_NIGHTS) {
          ctx.addIssue({ code: "custom", path: ["check_out"], message: t("tooLong", { max: MAX_NIGHTS }) });
        }
      }
      if (v.area && ROOM_AREAS.includes(v.area as HotelArea) && !v.room_number) {
        ctx.addIssue({ code: "custom", path: ["room_number"], message: t("roomRequired") });
      }
    });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      check_in: "",
      check_out: "",
      room_number: "",
      booking_name: "",
      booking_reference: "",
      area: "",
      area_detail: "",
      noticed_on: "",
      title: "",
      description: "",
      category_id: NONE,
      color: "",
      brand: "",
      secret_detail: "",
      id_number: "",
      guest_email: "",
      guest_phone: "",
      website: "",
    },
  });
  const area = form.watch("area");

  async function submit(v: Values) {
    const blank = (s?: string) => (s && s.trim() ? s.trim() : null);
    setSending(true);
    try {
      const result = await api.hotels.createRequest(slug, {
        check_in: v.check_in,
        check_out: v.check_out,
        room_number: blank(v.room_number),
        booking_name: v.booking_name.trim(),
        booking_reference: blank(v.booking_reference),
        area: v.area ? (v.area as HotelArea) : null,
        area_detail: blank(v.area_detail),
        noticed_on: blank(v.noticed_on),
        title: v.title.trim(),
        description: v.description.trim(),
        category_id: v.category_id && v.category_id !== NONE ? v.category_id : null,
        color: blank(v.color),
        brand: blank(v.brand),
        secret_detail: v.secret_detail.trim(),
        id_number: v.id_number.trim(),
        guest_email: v.guest_email.trim(),
        guest_phone: v.guest_phone.trim(),
        guest_locale: locale,
        website: v.website,
      });
      if (photos.length > 0) {
        try {
          await api.guestRequest.addPhotos(result.token, photos);
        } catch {
          //  The request is sent; photos can be added from the private page.
        }
      }
      rememberRequest({ token: result.token, reference: result.reference, hotel: hotelName });
      setCreated(result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setSending(false);
    }
  }

  if (created) return <Sent created={created} hotelName={hotelName} />;

  const text = (
    name: keyof Values,
    options: { type?: string; wide?: boolean; ltr?: boolean; optional?: boolean; hint?: string; max?: string } = {},
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={options.wide ? "sm:col-span-2" : undefined}>
          <FormLabel>
            {t(`field.${name}` as "field.title")}
            {options.optional ? (
              <span className="font-normal text-muted-foreground"> ({t("optional")})</span>
            ) : null}
          </FormLabel>
          <FormControl>
            <Input
              type={options.type ?? "text"}
              dir={options.ltr ? "ltr" : undefined}
              max={options.max}
              {...field}
              value={(field.value as string) ?? ""}
            />
          </FormControl>
          {options.hint ? <FormDescription>{options.hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-10" noValidate>
        <Section step={1} title={t("stayTitle")}>
          {text("check_in", { type: "date", max: today })}
          {text("check_out", { type: "date" })}
          {text("booking_name", { hint: t("bookingNameHint") })}
          {text("booking_reference", { optional: true })}
          {/* The number of the document shown at check-in: the staff compare it
              with the hotel's own record of the stay. */}
          <FormField
            control={form.control}
            name="id_number"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>{t("field.id_number")}</FormLabel>
                <FormControl>
                  <Input dir="ltr" autoComplete="off" placeholder={t("idPlaceholder")} {...field} />
                </FormControl>
                <FormDescription className="flex items-start gap-1.5">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  {t("idHint")}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        <Section step={2} title={t("whereTitle")}>
          <FormField
            control={form.control}
            name="area"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>
                  {t("field.area")}
                  <span className="font-normal text-muted-foreground"> ({t("optional")})</span>
                </FormLabel>
                <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {HOTEL_AREAS.map((value) => {
                    const Icon = AREA_ICON[value];
                    const selected = field.value === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => field.onChange(selected ? "" : value)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border p-3 text-start text-body-sm transition-colors",
                          selected ? "border-primary bg-primary/5 font-medium" : "hover:bg-accent/50",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                        {te(value)}
                      </button>
                    );
                  })}
                </div>
              </FormItem>
            )}
          />
          {text("room_number", {
            ltr: true,
            optional: !(area && ROOM_AREAS.includes(area as HotelArea)),
          })}
          {text("noticed_on", { type: "date", optional: true, max: today })}
          {text("area_detail", { wide: true, optional: true, hint: t("areaDetailHint") })}
        </Section>

        <Section step={3} title={t("itemTitle")}>
          {text("title", { wide: true })}
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>{t("field.description")}</FormLabel>
                <FormControl>
                  <Textarea rows={4} placeholder={t("descriptionPlaceholder")} {...field} />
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
                  {t("field.category_id")}
                  <span className="font-normal text-muted-foreground"> ({t("optional")})</span>
                </FormLabel>
                <Select value={field.value ?? NONE} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NONE}>{t("noCategory")}</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            {text("color", { optional: true })}
            {text("brand", { optional: true })}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <p className="text-body-sm font-medium">
              {t("photos")}
              <span className="font-normal text-muted-foreground"> ({t("optional")})</span>
            </p>
            <PhotoPicker files={photos} onChange={setPhotos} max={3} hint={t("photosHint")} />
          </div>
        </Section>

        <Section step={4} title={t("proofTitle")}>
          <FormField
            control={form.control}
            name="secret_detail"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>{t("field.secret_detail")}</FormLabel>
                <FormControl>
                  <Textarea rows={2} placeholder={t("secretPlaceholder")} {...field} />
                </FormControl>
                <FormDescription className="flex items-start gap-1.5">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  {t("secretHint")}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        <Section step={5} title={t("contactTitle")}>
          {text("guest_email", { type: "email", ltr: true })}
          {text("guest_phone", { type: "tel", ltr: true })}
        </Section>

        {/* Hidden from people; a bot that fills it gets a polite, empty success. */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
          {...form.register("website")}
        />

        <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
          <p className="text-caption text-muted-foreground">{t("privacy")}</p>
          <Button type="submit" size="lg" disabled={sending} className="w-full sm:w-auto">
            {sending ? <Spinner /> : null}
            {t("submit")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
