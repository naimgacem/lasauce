"use client";

import * as React from "react";
import {
  Building2,
  Camera,
  Check,
  CircleDot,
  CreditCard,
  KeyRound,
  Package,
  Phone,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { FullPageLoader, Spinner } from "@/components/feedback/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/features/hotels/staff/confirm-dialog";
import { wilayasFor } from "@/lib/algeria-wilayas";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ApiError } from "@/types/api";
import type { DeliveryMode, GuestRequest, HotelReturn, RequestStatus } from "@/types/hotel";
import {
  forgetRequest,
  rememberRequest,
  savedRequests,
  useGuestAction,
  useGuestRequest,
  useGuestToken,
} from "./use-guest-request";

const STATUS_VARIANT: Record<RequestStatus, "processing-soft" | "found-soft" | "secondary" | "destructive-soft" | "outline"> = {
  open: "processing-soft",
  waiting: "processing-soft",
  approved: "found-soft",
  closed: "secondary",
  declined: "destructive-soft",
  expired: "outline",
  canceled: "outline",
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const t = useTranslations("hotelEnums.requestStatus");
  return <Badge variant={STATUS_VARIANT[status]}>{t(status)}</Badge>;
}

function Money({ amount }: { amount: number | null }) {
  const locale = useLocale();
  if (amount === null) return <span>—</span>;
  return <bdi className="font-medium tabular-nums">{formatPrice(amount, "dzd", locale)}</bdi>;
}

export function PriceBreakdown({ ret }: { ret: HotelReturn }) {
  const t = useTranslations("hotels.guest");
  return (
    <dl className="space-y-1.5 rounded-xl border border-premium-ink/25 bg-premium-muted/40 p-4 text-body-sm">
      <div className="flex justify-between gap-4">
        <dt>{t("courierPrice")}</dt>
        <dd><Money amount={ret.courier_price} /></dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>{t("serviceFee")}</dt>
        <dd><Money amount={ret.service_fee} /></dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-premium-ink/20 pt-1.5 text-body font-semibold">
        <dt>{t("total")}</dt>
        <dd><Money amount={ret.total_amount} /></dd>
      </div>
    </dl>
  );
}

const TRACK = ["booked", "handed_over", "in_transit", "out_for_delivery", "delivered"] as const;

export function Tracking({ ret }: { ret: HotelReturn }) {
  const t = useTranslations("hotelEnums.shipmentStatus");
  const tg = useTranslations("hotels.guest");
  const locale = useLocale();
  const shipment = ret.shipment;
  if (!shipment) return null;
  const at = new Map(shipment.events.map((e) => [e.status, e.at]));
  const reached = TRACK.indexOf(shipment.status as (typeof TRACK)[number]);
  return (
    <div className="space-y-3">
      <p className="text-caption text-muted-foreground">
        {tg("tracking")} <bdi className="font-mono">{shipment.tracking_number}</bdi>
      </p>
      <ol className="space-y-2">
        {TRACK.map((step, i) => (
          <li key={step} className="flex items-center gap-3 text-body-sm">
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border",
                i <= reached ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {i <= reached ? <Check className="h-3.5 w-3.5" aria-hidden /> : <CircleDot className="h-3 w-3" aria-hidden />}
            </span>
            <span className={cn(i <= reached ? "font-medium" : "text-muted-foreground")}>{t(step)}</span>
            {at.get(step) ? (
              <span className="ms-auto text-caption text-muted-foreground">
                {formatDateTime(at.get(step) as string, locale)}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

function CourierForm({ token, request }: { token: string; request: GuestRequest }) {
  const t = useTranslations("hotels.guest");
  const tm = useTranslations("hotelEnums.deliveryMode");
  const locale = useLocale();
  const actions = useGuestAction(token);
  const [wilaya, setWilaya] = React.useState<number | null>(null);
  const [mode, setMode] = React.useState<DeliveryMode>("stopdesk");
  const [commune, setCommune] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [rates, setRates] = React.useState<Record<string, number> | null>(null);

  React.useEffect(() => {
    if (!wilaya) return;
    let alive = true;
    import("@/services").then(({ api }) =>
      api.guestRequest.rates(token, wilaya).then((r) => {
        if (alive) setRates(Object.fromEntries(r.rates.map((x) => [x.delivery_mode, x.total_amount])));
      }),
    );
    return () => {
      alive = false;
    };
  }, [token, wilaya]);

  const valid =
    wilaya && commune.trim().length >= 2 && name.trim().length >= 2 && phone.trim().length >= 6 &&
    (mode === "stopdesk" || address.trim().length > 3);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>{t("wilaya")}</Label>
          <Select value={wilaya ? String(wilaya) : undefined} onValueChange={(v) => setWilaya(Number(v))}>
            <SelectTrigger>
              <SelectValue placeholder={t("wilayaPlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              {wilayasFor(locale).map((w) => (
                <SelectItem key={w.code} value={String(w.code)}>
                  {w.code} · {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>{t("commune")}</Label>
          <Input value={commune} onChange={(e) => setCommune(e.target.value)} />
        </div>
      </div>
      <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
        {(["stopdesk", "home"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "flex items-center justify-between rounded-lg border p-3 text-start text-body-sm",
              mode === m ? "border-primary bg-primary/5 font-medium" : "hover:bg-accent/50",
            )}
          >
            <span>{tm(m)}</span>
            {rates ? <Money amount={rates[m]} /> : null}
          </button>
        ))}
      </div>
      {mode === "home" ? (
        <div className="grid gap-1.5">
          <Label>{t("address")}</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>{t("recipient")}</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={request.title ? undefined : ""} />
        </div>
        <div className="grid gap-1.5">
          <Label>{t("recipientPhone")}</Label>
          <Input dir="ltr" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
      </div>
      <p className="text-caption text-muted-foreground">{t("feeNote")}</p>
      <Button
        disabled={!valid || actions.courier.isPending}
        onClick={() =>
          actions.courier.mutate({
            delivery_mode: mode,
            wilaya_code: wilaya as number,
            commune: commune.trim(),
            address: mode === "home" ? address.trim() : null,
            recipient_name: name.trim(),
            recipient_phone: phone.trim(),
          })
        }
      >
        {actions.courier.isPending ? <Spinner /> : <Truck className="h-4 w-4" aria-hidden />}
        {t("confirmCourier")}
      </Button>
    </div>
  );
}

function ReturnPanel({ token, request }: { token: string; request: GuestRequest }) {
  const t = useTranslations("hotels.guest");
  const actions = useGuestAction(token);
  const ret = request.hotel_return as HotelReturn;
  const [method, setMethod] = React.useState<"reception" | "proxy" | "courier" | null>(null);
  const [proxyName, setProxyName] = React.useState("");
  const code = actions.pickup.data?.code;
  const choosing = ret.status === "awaiting_choice" || method !== null;

  const options = [
    { key: "reception" as const, icon: Building2 },
    { key: "proxy" as const, icon: UserRound },
    { key: "courier" as const, icon: Truck },
  ];

  return (
    <Card className="border-found/30">
      <CardHeader className="pb-3">
        <CardTitle className="text-heading-3">{t("foundTitle")}</CardTitle>
        {request.matched_item ? (
          <div className="flex items-center gap-3 pt-2">
            {request.matched_item.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed private URL
              <img src={request.matched_item.photo_url} alt="" className="h-14 w-14 rounded-lg border object-cover" />
            ) : null}
            <div className="text-body-sm">
              <p className="font-medium">{request.matched_item.title}</p>
              <p className="text-caption text-muted-foreground">{t("foundBody")}</p>
            </div>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-5">
        {code ? (
          <div className="space-y-2 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-5 text-center">
            <p className="text-body-sm font-medium">{t("codeTitle")}</p>
            <p className="font-mono text-display tracking-[0.3em]" dir="ltr">{code}</p>
            <p className="text-caption text-muted-foreground">{t("codeHint")}</p>
          </div>
        ) : null}

        {ret.status === "awaiting_pickup" && !code && !method ? (
          <div className="space-y-2 text-body-sm">
            <p>
              {ret.method === "proxy" ? t("pickupProxy", { name: ret.proxy_name ?? "" }) : t("pickupReception")}
            </p>
            <p className="text-muted-foreground">{t("codeLost")}</p>
            <Button
              size="sm"
              variant="outline"
              disabled={actions.pickup.isPending}
              onClick={() =>
                actions.pickup.mutate({
                  method: ret.method === "proxy" ? "proxy" : "reception",
                  proxyName: ret.proxy_name ?? undefined,
                })
              }
            >
              <KeyRound className="h-4 w-4" aria-hidden />
              {t("newCode")}
            </Button>
          </div>
        ) : null}

        {ret.status === "awaiting_payment" && method === null ? (
          <div className="space-y-3">
            <p className="text-body-sm">{t("payIntro")}</p>
            <PriceBreakdown ret={ret} />
            <div className="flex flex-wrap gap-2">
              <Button disabled={actions.pay.isPending} onClick={() => actions.pay.mutate("edahabia")}>
                {actions.pay.isPending ? <Spinner /> : <CreditCard className="h-4 w-4" aria-hidden />}
                {t("payEdahabia")}
              </Button>
              <Button variant="outline" disabled={actions.pay.isPending} onClick={() => actions.pay.mutate("cib")}>
                {t("payCib")}
              </Button>
            </div>
            <p className="text-caption text-muted-foreground">{t("payDemo")}</p>
          </div>
        ) : null}

        {(ret.status === "preparing" || ret.status === "in_transit") ? (
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-body-sm font-medium">
              <Package className="h-4 w-4" aria-hidden />
              {ret.status === "preparing" ? t("preparing") : t("inTransit")}
            </p>
            <Tracking ret={ret} />
          </div>
        ) : null}

        {ret.status === "completed" ? (
          <p className="flex items-center gap-2 text-body-sm font-medium text-found">
            <Check className="h-4 w-4" aria-hidden />
            {ret.method === "courier" ? t("delivered") : t("collected")}
          </p>
        ) : null}

        {ret.status === "awaiting_choice" || ret.status === "awaiting_pickup" || ret.status === "awaiting_payment" ? (
          <div className="space-y-3">
            {ret.status !== "awaiting_choice" && !choosing ? null : (
              <p className="text-body-sm font-medium">{t("chooseTitle")}</p>
            )}
            {ret.status !== "awaiting_choice" && method === null ? (
              <Button variant="ghost" size="sm" onClick={() => setMethod("reception")}>
                {t("changeMethod")}
              </Button>
            ) : (
              <>
                <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
                  {options.map(({ key, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={method === key}
                      onClick={() => setMethod(key)}
                      className={cn(
                        "space-y-1 rounded-xl border p-4 text-start transition-colors",
                        method === key ? "border-primary bg-primary/5" : "hover:bg-accent/50",
                      )}
                    >
                      <Icon className="h-5 w-5 text-primary" aria-hidden />
                      <p className="text-body-sm font-medium">{t(`method.${key}`)}</p>
                      <p className="text-caption text-muted-foreground">{t(`methodHint.${key}`)}</p>
                    </button>
                  ))}
                </div>
                {method === "proxy" ? (
                  <div className="grid max-w-sm gap-1.5">
                    <Label>{t("proxyName")}</Label>
                    <Input value={proxyName} onChange={(e) => setProxyName(e.target.value)} />
                  </div>
                ) : null}
                {method === "reception" || method === "proxy" ? (
                  <Button
                    disabled={actions.pickup.isPending || (method === "proxy" && proxyName.trim().length < 2)}
                    onClick={() =>
                      actions.pickup.mutate(
                        { method, proxyName: method === "proxy" ? proxyName.trim() : undefined },
                        { onSuccess: () => setMethod(null) },
                      )
                    }
                  >
                    {actions.pickup.isPending ? <Spinner /> : <KeyRound className="h-4 w-4" aria-hidden />}
                    {t("getCode")}
                  </Button>
                ) : null}
                {method === "courier" ? <CourierForm token={token} request={request} /> : null}
              </>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Timeline({ request }: { request: GuestRequest }) {
  const t = useTranslations("hotelEnums.event");
  const locale = useLocale();
  return (
    <ol className="space-y-3 border-s ps-5">
      {request.events.map((e, i) => (
        <li key={i} className="relative text-body-sm">
          <span className="absolute -start-[1.6rem] top-1 h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />
          <p className="font-medium">{t(e.type as "submitted")}</p>
          <p className="text-caption text-muted-foreground">{formatDateTime(e.created_at, locale)}</p>
        </li>
      ))}
    </ol>
  );
}

function RequestPage({ token, request }: { token: string; request: GuestRequest }) {
  const t = useTranslations("hotels.guest");
  const tr = useTranslations("hotelEnums.declineReason");
  const locale = useLocale();
  const actions = useGuestAction(token);
  const [confirmCancel, setConfirmCancel] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const editable = request.status === "open" || request.status === "waiting";

  React.useEffect(() => {
    rememberRequest({ token, reference: request.reference, hotel: request.hotel.name });
  }, [token, request.reference, request.hotel.name]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-overline text-primary">{request.hotel.name}</p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-heading-1">{request.title}</h1>
          <RequestStatusBadge status={request.status} />
        </div>
        <p className="text-body-sm text-muted-foreground">
          {t("reference")} <bdi className="font-mono font-medium">{request.reference}</bdi> ·{" "}
          {t("stay", { from: formatDate(request.check_in, locale), to: formatDate(request.check_out, locale) })}
          {request.room_number ? <> · {t("room", { room: request.room_number })}</> : null}
        </p>
      </div>

      {editable ? (
        <Card>
          <CardContent className="space-y-1 p-5">
            <p className="font-medium">{request.status === "waiting" ? t("waitingTitle") : t("openTitle")}</p>
            <p className="text-body-sm text-muted-foreground">
              {request.status === "waiting" ? t("waitingBody") : t("openBody")}
            </p>
          </CardContent>
        </Card>
      ) : null}
      {request.status === "declined" ? (
        <Card className="border-destructive/30">
          <CardContent className="space-y-1 p-5">
            <p className="font-medium">{t("declinedTitle")}</p>
            <p className="text-body-sm text-muted-foreground">
              {request.decline_reason ? tr(request.decline_reason) : null}
            </p>
          </CardContent>
        </Card>
      ) : null}
      {request.hotel_return ? <ReturnPanel token={token} request={request} /> : null}

      <div className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardContent className="space-y-4 p-5">
            <p className="whitespace-pre-line text-body-sm">{request.description}</p>
            <div className="flex flex-wrap gap-2">
              {request.photos.map((url) => (
                // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                <img key={url} src={url} alt="" className="h-20 w-20 rounded-lg border object-cover" />
              ))}
              {editable && request.photos.length < 3 ? (
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  disabled={actions.photos.isPending}
                  className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-caption text-muted-foreground hover:bg-accent/50"
                >
                  {actions.photos.isPending ? <Spinner /> : <Camera className="h-5 w-5" aria-hidden />}
                  {t("addPhoto")}
                </button>
              ) : null}
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, 3 - request.photos.length);
                  e.target.value = "";
                  if (files.length) actions.photos.mutate(files);
                }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t pt-4 text-caption text-muted-foreground">
              <Phone className="h-3.5 w-3.5" aria-hidden />
              {t("hotelPhone")} <bdi dir="ltr">{request.hotel.phone}</bdi>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-heading-4">{t("timeline")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Timeline request={request} />
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        {editable ? (
          <Button variant="ghost" onClick={() => setConfirmCancel(true)}>
            <X className="h-4 w-4" aria-hidden />
            {t("cancel")}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          onClick={() => {
            forgetRequest(token);
            window.location.hash = "";
            window.location.reload();
          }}
        >
          {t("forget")}
        </Button>
      </div>
      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={t("cancelTitle")}
        description={t("cancelBody")}
        confirmLabel={t("cancel")}
        destructive
        pending={actions.cancel.isPending}
        onConfirm={() => actions.cancel.mutateAsync()}
      />
    </div>
  );
}

export function GuestRequestView() {
  const t = useTranslations("hotels.guest");
  const [token, setToken] = useGuestToken();
  const { data, isPending, error, refetch } = useGuestRequest(token);
  const [saved, setSaved] = React.useState<ReturnType<typeof savedRequests>>([]);
  React.useEffect(() => setSaved(savedRequests()), []);

  if (!token) {
    return (
      <div className="space-y-6">
        <EmptyState icon={KeyRound} title={t("noLinkTitle")} description={t("noLinkBody")} />
        {saved.length ? (
          <ul className="mx-auto max-w-md space-y-2">
            {saved.map((s) => (
              <li key={s.token}>
                <button
                  type="button"
                  onClick={() => setToken(s.token)}
                  className="flex w-full items-center justify-between rounded-lg border p-3 text-body-sm hover:bg-accent/50"
                >
                  <span>{s.hotel}</span>
                  <bdi className="font-mono">{s.reference}</bdi>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
  if (isPending) return <FullPageLoader />;
  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return <EmptyState icon={KeyRound} title={t("badLinkTitle")} description={t("badLinkBody")} />;
    }
    return <ErrorState onRetry={() => refetch()} />;
  }
  return <RequestPage token={token} request={data} />;
}
