"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Spinner } from "@/components/feedback/loading";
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
import { useRouter } from "@/i18n/navigation";
import { WILAYA_CODE_MAX, WILAYA_CODE_MIN, wilayasFor } from "@/lib/algeria-wilayas";
import { ROUTES } from "@/lib/routes";
import { useApplyHotel } from "../hooks/use-hotel-staff";

const PHONE = /^\+?[0-9 ()-]{6,32}$/;

function Optional() {
  const tc = useTranslations("common");
  return <span className="font-normal text-muted-foreground">({tc("optional")})</span>;
}

export function JoinForm() {
  const t = useTranslations("hotelStaff.join");
  const locale = useLocale();
  const router = useRouter();
  const apply = useApplyHotel();

  const schema = z.object({
    name: z.string().trim().min(2, t("nameError")).max(160),
    wilaya_code: z.coerce.number().int().min(WILAYA_CODE_MIN, t("wilayaError")).max(WILAYA_CODE_MAX),
    city: z.string().trim().min(2, t("cityError")).max(120),
    address: z.string().trim().min(5, t("addressError")).max(300),
    phone: z.string().trim().regex(PHONE, t("phoneError")),
    email: z.string().trim().email(t("emailError")).optional().or(z.literal("")),
    stars: z.string().optional(),
    legal_name: z.string().trim().max(200).optional(),
    registration_number: z.string().trim().max(64).optional(),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      city: "",
      address: "",
      phone: "",
      email: "",
      stars: "",
      legal_name: "",
      registration_number: "",
    },
  });

  async function onSubmit(values: Values) {
    try {
      const membership = await apply.mutateAsync({
        name: values.name,
        wilaya_code: values.wilaya_code,
        city: values.city,
        address: values.address,
        phone: values.phone,
        email: values.email || null,
        stars: values.stars ? Number(values.stars) : null,
        legal_name: values.legal_name || null,
        registration_number: values.registration_number || null,
      });
      toast.success(t("submitted"));
      router.replace(ROUTES.staff(membership.hotel.id));
    } catch {
      //  The mutation's toast reports the error; the form keeps its values.
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>{t("name")}</FormLabel>
                  <FormControl>
                    <Input autoComplete="organization" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="wilaya_code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("wilaya")}</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : undefined}
                    onValueChange={(v) => field.onChange(Number(v))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("wilayaPlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-72">
                      {wilayasFor(locale).map((w) => (
                        <SelectItem key={w.code} value={String(w.code)}>
                          {w.code} · {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("city")}</FormLabel>
                  <FormControl>
                    <Input autoComplete="address-level2" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>{t("address")}</FormLabel>
                  <FormControl>
                    <Input autoComplete="street-address" {...field} />
                  </FormControl>
                  <FormDescription>{t("addressHint")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("phone")}</FormLabel>
                  <FormControl>
                    <Input type="tel" dir="ltr" autoComplete="tel" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t("email")} <Optional />
                  </FormLabel>
                  <FormControl>
                    <Input type="email" dir="ltr" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="stars"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t("stars")} <Optional />
                  </FormLabel>
                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("starsPlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {"★".repeat(n)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="legal_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t("legalName")} <Optional />
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="registration_number"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>
                    {t("registrationNumber")} <Optional />
                  </FormLabel>
                  <FormControl>
                    <Input dir="ltr" {...field} />
                  </FormControl>
                  <FormDescription>{t("registrationHint")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="sm:col-span-2">
              <Button type="submit" disabled={apply.isPending}>
                {apply.isPending ? <Spinner /> : null}
                {t("submit")}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
