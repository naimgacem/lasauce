"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Lock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Spinner } from "@/components/feedback/loading";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Link } from "@/i18n/navigation";
import { wilayasFor } from "@/lib/algeria-wilayas";
import { ROUTES } from "@/lib/routes";
import type { Hotel, MoneyMethod } from "@/types/hotel";
import { useUpdateHotel } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";

const PHONE = /^\+?[0-9 ()-]{6,32}$/;
const RETENTION_MIN = 14;
const RETENTION_MAX = 365;
const NO_STARS = "none";
const NO_PAYOUT = "none";
const PAYOUT_METHODS: MoneyMethod[] = ["ccp", "baridimob", "bank_transfer"];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-heading-4">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">{children}</CardContent>
    </Card>
  );
}

function SettingsForm({ hotel, readOnly }: { hotel: Hotel; readOnly: boolean }) {
  const t = useTranslations("hotelStaff.settings");
  const tm = useTranslations("hotelEnums.money");
  const locale = useLocale();
  const { hotelId, isOwner } = useHotelContext();
  const update = useUpdateHotel(hotelId);
  const wilaya = wilayasFor(locale).find((w) => w.code === hotel.wilaya_code);

  const schema = z.object({
    name: z.string().trim().min(2, t("nameError")).max(160),
    city: z.string().trim().min(2, t("cityError")).max(120),
    address: z.string().trim().min(5, t("addressError")).max(300),
    phone: z.string().trim().regex(PHONE, t("phoneError")),
    email: z.string().trim().email(t("emailError")).optional().or(z.literal("")),
    stars: z.string(),
    legal_name: z.string().trim().max(200).optional(),
    registration_number: z.string().trim().max(64).optional(),
    retention_days: z.coerce
      .number()
      .int()
      .min(RETENTION_MIN, t("retentionError", { min: RETENTION_MIN, max: RETENTION_MAX }))
      .max(RETENTION_MAX, t("retentionError", { min: RETENTION_MIN, max: RETENTION_MAX })),
    courier_enabled: z.boolean(),
    payout_method: z.string(),
    payout_account: z.string().trim().max(64).optional(),
  });
  type Values = z.infer<typeof schema>;

  const defaults = (h: Hotel): Values => ({
    name: h.name,
    city: h.city,
    address: h.address,
    phone: h.phone,
    email: h.email ?? "",
    stars: h.stars ? String(h.stars) : NO_STARS,
    legal_name: h.legal_name ?? "",
    registration_number: h.registration_number ?? "",
    retention_days: h.retention_days,
    courier_enabled: h.courier_enabled,
    payout_method: h.payout_method ?? NO_PAYOUT,
    payout_account: h.payout_account ?? "",
  });

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults(hotel) });

  async function submit(values: Values) {
    try {
      const saved = await update.mutateAsync({
        name: values.name,
        city: values.city,
        address: values.address,
        phone: values.phone,
        email: values.email || null,
        stars: values.stars === NO_STARS ? null : Number(values.stars),
        legal_name: values.legal_name || null,
        registration_number: values.registration_number || null,
        retention_days: values.retention_days,
        courier_enabled: values.courier_enabled,
        payout_method:
          values.payout_method === NO_PAYOUT ? null : (values.payout_method as MoneyMethod),
        payout_account: values.payout_account || null,
      });
      form.reset(defaults(saved));
    } catch {
      //  Reported by the mutation's toast.
    }
  }

  const text = (
    name: "name" | "city" | "address" | "phone" | "email" | "legal_name" | "registration_number",
    options: { wide?: boolean; ltr?: boolean; hint?: string } = {},
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={options.wide ? "sm:col-span-2" : undefined}>
          <FormLabel>{t(`field.${name}`)}</FormLabel>
          <FormControl>
            <Input {...field} dir={options.ltr ? "ltr" : undefined} disabled={readOnly} />
          </FormControl>
          {options.hint ? <FormDescription>{options.hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-6">
        <Section title={t("hotelTitle")} description={t("hotelBody")}>
          {text("name", { wide: true })}
          <div className="space-y-2">
            <p className="text-body-sm font-medium">{t("field.wilaya")}</p>
            <p className="flex h-10 items-center rounded-md border bg-muted/40 px-3 text-body-sm text-muted-foreground">
              {wilaya ? `${wilaya.code} · ${wilaya.name}` : hotel.wilaya_code}
            </p>
          </div>
          {text("city")}
          {text("address", { wide: true, hint: t("addressHint") })}
          {text("phone", { ltr: true })}
          {text("email", { ltr: true })}
          <FormField
            control={form.control}
            name="stars"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("field.stars")}</FormLabel>
                <Select value={field.value} onValueChange={field.onChange} disabled={readOnly}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NO_STARS}>{t("noStars")}</SelectItem>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {"★".repeat(n)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
          <div className="space-y-2">
            <p className="text-body-sm font-medium">{t("publicPage")}</p>
            {hotel.status === "verified" ? (
              <Link
                href={ROUTES.hotel(hotel.slug)}
                className="inline-flex h-10 items-center gap-1.5 text-body-sm text-primary underline-offset-4 hover:underline"
                target="_blank"
              >
                <bdi dir="ltr">/hotels/{hotel.slug}</bdi>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </Link>
            ) : (
              <p className="flex h-10 items-center text-body-sm text-muted-foreground">
                {t("publicPageAfterVerification")}
              </p>
            )}
          </div>
        </Section>

        <Section title={t("verificationTitle")} description={t("verificationBody")}>
          {text("legal_name")}
          {text("registration_number", { ltr: true })}
        </Section>

        <Section title={t("registerTitle")}>
          <FormField
            control={form.control}
            name="retention_days"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("field.retention_days")}</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={RETENTION_MIN}
                    max={RETENTION_MAX}
                    {...field}
                    disabled={readOnly}
                  />
                </FormControl>
                <FormDescription>{t("retentionHint")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="courier_enabled"
            render={({ field }) => (
              <FormItem className="flex items-start justify-between gap-4 space-y-0 rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel>{t("field.courier_enabled")}</FormLabel>
                  <FormDescription>{t("courierHint")}</FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={readOnly}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </Section>

        {isOwner ? (
          <Section title={t("payoutTitle")} description={t("payoutBody")}>
            <FormField
              control={form.control}
              name="payout_method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("field.payout_method")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={readOnly}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_PAYOUT}>{t("noPayout")}</SelectItem>
                      {PAYOUT_METHODS.map((method) => (
                        <SelectItem key={method} value={method}>
                          {tm(method)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="payout_account"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("field.payout_account")}</FormLabel>
                  <FormControl>
                    <Input dir="ltr" {...field} disabled={readOnly} />
                  </FormControl>
                  <FormDescription>{t("payoutAccountHint")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>
        ) : null}

        {!readOnly ? (
          <div className="flex justify-end">
            <Button type="submit" disabled={update.isPending || !form.formState.isDirty}>
              {update.isPending ? <Spinner /> : null}
              {t("save")}
            </Button>
          </div>
        ) : null}
      </form>
    </Form>
  );
}

export function SettingsView() {
  const t = useTranslations("hotelStaff.settings");
  const { membership, isOwner, isSuspended } = useHotelContext();
  const readOnly = !isOwner || isSuspended;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      {readOnly ? (
        <p className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-body-sm text-muted-foreground">
          <Lock className="h-4 w-4 shrink-0" aria-hidden />
          {isSuspended ? t("suspendedReadOnly") : t("ownerOnly")}
        </p>
      ) : null}
      <SettingsForm key={membership.hotel.id} hotel={membership.hotel} readOnly={readOnly} />
    </div>
  );
}
