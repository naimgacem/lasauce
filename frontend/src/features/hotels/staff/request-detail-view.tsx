"use client";

import * as React from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  ImageOff,
  KeyRound,
  Lock,
  Mail,
  Package,
  Phone,
  RefreshCw,
  SearchX,
  Sparkles,
  ThumbsDown,
  Truck,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Spinner } from "@/components/feedback/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ConfidenceBar } from "@/features/admin/components/primitives";
import { PriceBreakdown, RequestStatusBadge, Tracking } from "@/features/hotels/guest/guest-request-view";
import { Link } from "@/i18n/navigation";
import { formatDate, formatDateTime } from "@/lib/format";
import { AREA_ICON } from "@/lib/hotel";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ApiError } from "@/types/api";
import {
  DECLINE_REASONS,
  type DeclineReason,
  type HotelReturn,
  type MatchCandidate,
  type StaffRequest,
} from "@/types/hotel";
import {
  useHandover,
  useHotelRequest,
  useRequestAction,
  useVerifyPickup,
} from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-sm">{children}</dd>
    </div>
  );
}

function ReasonChip({ code, tone }: { code: string; tone: "positive" | "negative" | "neutral" }) {
  const t = useTranslations("hotelStaff.reasons");
  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-caption",
        tone === "positive" && "border-found/25 bg-found-muted text-found",
        tone === "negative" && "border-destructive/25 bg-destructive/10 text-destructive",
        tone === "neutral" && "bg-muted text-muted-foreground",
      )}
    >
      {t(code as "same_room")}
    </span>
  );
}

function CandidateCard({
  candidate,
  canDecide,
  onApprove,
  onDismiss,
  busy,
}: {
  candidate: MatchCandidate;
  canDecide: boolean;
  onApprove: () => void;
  onDismiss: () => void;
  busy: boolean;
}) {
  const t = useTranslations("hotelStaff.request");
  const te = useTranslations("hotelEnums.area");
  const locale = useLocale();
  const { hotelId } = useHotelContext();
  const item = candidate.item;
  const Icon = AREA_ICON[item.found_area];
  return (
    <div className="flex gap-4 rounded-xl border bg-card p-4">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-muted">
        {item.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed private URL
          <img src={item.images[0].url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageOff className="h-5 w-5" aria-hidden />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link
              href={ROUTES.staffItem(hotelId, item.id)}
              className="font-medium underline-offset-4 hover:underline"
            >
              {item.title}
            </Link>
            <p className="text-caption text-muted-foreground">
              <bdi className="font-mono">{item.reference}</bdi> ·{" "}
              <Icon className="inline h-3 w-3" aria-hidden /> {te(item.found_area)}
              {item.room_number ? ` ${item.room_number}` : ""} · {formatDate(item.found_at, locale)}
            </p>
          </div>
          <ConfidenceBar value={candidate.confidence} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {candidate.reasons.map((r) => (
            <ReasonChip key={r.code} code={r.code} tone={r.tone} />
          ))}
        </div>
        {canDecide ? (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" onClick={onApprove} disabled={busy}>
              <Check className="h-4 w-4" aria-hidden />
              {t("approve")}
            </Button>
            <Button size="sm" variant="ghost" onClick={onDismiss} disabled={busy}>
              <X className="h-4 w-4" aria-hidden />
              {t("dismiss")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ApproveDialog({
  request,
  candidate,
  onClose,
}: {
  request: StaffRequest;
  candidate: MatchCandidate | null;
  onClose: () => void;
}) {
  const t = useTranslations("hotelStaff.request");
  const { hotelId } = useHotelContext();
  const action = useRequestAction(hotelId, request.id);
  const [checked, setChecked] = React.useState(false);
  React.useEffect(() => setChecked(false), [candidate]);
  return (
    <Dialog open={candidate !== null} onOpenChange={(open) => !open && !action.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("approveTitle", { reference: candidate?.item.reference ?? "" })}</DialogTitle>
          <DialogDescription>{t("approveBody")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-body-sm">
          <p>
            <span className="text-muted-foreground">{t("bookingName")}:</span> {request.booking_name}
            {request.booking_reference ? ` · ${request.booking_reference}` : ""}
          </p>
          <p className="flex items-start gap-1.5">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{request.secret_detail}</span>
          </p>
          {request.guest_id_number ? (
            <p>
              <span className="text-muted-foreground">{t("idNumber")}:</span>{" "}
              <bdi dir="ltr" className="font-medium">{request.guest_id_number}</bdi>
            </p>
          ) : null}
        </div>
        <label className="flex items-start gap-2 text-body-sm">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-primary"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          {t("ownershipChecked")}
        </label>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onClose} disabled={action.isPending}>
            {t("cancel")}
          </Button>
          <Button
            disabled={!checked || action.isPending}
            onClick={() =>
              candidate &&
              action.mutate({ kind: "approve", itemId: candidate.item.id }, { onSuccess: onClose })
            }
          >
            {action.isPending ? <Spinner /> : null}
            {t("approve")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeclineDialog({ request, open, onClose }: { request: StaffRequest; open: boolean; onClose: () => void }) {
  const t = useTranslations("hotelStaff.request");
  const tr = useTranslations("hotelEnums.declineReason");
  const { hotelId } = useHotelContext();
  const action = useRequestAction(hotelId, request.id);
  const [reason, setReason] = React.useState<DeclineReason>("not_found");
  const [note, setNote] = React.useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !action.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("declineTitle")}</DialogTitle>
          <DialogDescription>{t("declineBody")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Select value={reason} onValueChange={(v) => setReason(v as DeclineReason)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DECLINE_REASONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {tr(r)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("notePlaceholder")} />
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onClose} disabled={action.isPending}>
            {t("cancel")}
          </Button>
          <Button
            variant="destructive"
            disabled={action.isPending}
            onClick={() => action.mutate({ kind: "decline", reason, note }, { onSuccess: onClose })}
          >
            {action.isPending ? <Spinner /> : null}
            {t("decline")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function VerifyPickupDialog({
  ret,
  open,
  onClose,
}: {
  ret: { id: string; method: string | null; proxy_name: string | null };
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("hotelStaff.returns");
  const { hotelId } = useHotelContext();
  const verify = useVerifyPickup(hotelId);
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [idChecked, setIdChecked] = React.useState(false);
  React.useEffect(() => {
    if (open) {
      setCode("");
      setName(ret.proxy_name ?? "");
      setIdChecked(false);
    }
  }, [open, ret.proxy_name]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !verify.isPending && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("verifyTitle")}</DialogTitle>
          <DialogDescription>
            {ret.method === "proxy" ? t("verifyProxy", { name: ret.proxy_name ?? "" }) : t("verifyBody")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>{t("code")}</Label>
            <Input
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              className="text-center font-mono text-heading-3 tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>{t("collectedBy")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <label className="flex items-start gap-2 text-body-sm">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-primary"
              checked={idChecked}
              onChange={(e) => setIdChecked(e.target.checked)}
            />
            {t("idChecked")}
          </label>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onClose} disabled={verify.isPending}>
            {t("cancel")}
          </Button>
          <Button
            disabled={code.length !== 6 || verify.isPending}
            onClick={() =>
              verify.mutate(
                { returnId: ret.id, code, collected_by_name: name || null, id_checked: idChecked },
                { onSuccess: onClose },
              )
            }
          >
            {verify.isPending ? <Spinner /> : <KeyRound className="h-4 w-4" aria-hidden />}
            {t("handOver")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StaffReturnPanel({ request, ret }: { request: StaffRequest; ret: HotelReturn }) {
  const t = useTranslations("hotelStaff.returns");
  const tr = useTranslations("hotelEnums.returnStatus");
  const tm = useTranslations("hotelEnums.returnMethod");
  const { hotelId, isSuspended } = useHotelContext();
  const handover = useHandover(hotelId);
  const [verifying, setVerifying] = React.useState(false);
  return (
    <Card className="border-found/30">
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center gap-2 text-heading-4">
          {t("panelTitle")}
          <Badge variant="outline">{tr(ret.status)}</Badge>
          {ret.method ? <Badge variant="secondary">{tm(ret.method)}</Badge> : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {request.matched_item ? (
          <p className="text-body-sm">
            {t("item")} <bdi className="font-mono font-medium">{request.matched_item.reference}</bdi> ·{" "}
            {request.matched_item.title}
            {request.matched_item.storage_location ? ` · ${request.matched_item.storage_location}` : ""}
          </p>
        ) : null}
        {ret.status === "awaiting_choice" ? (
          <p className="text-body-sm text-muted-foreground">{t("awaitingChoice")}</p>
        ) : null}
        {ret.status === "awaiting_pickup" ? (
          <div className="space-y-2">
            <p className="text-body-sm">
              {ret.method === "proxy" ? t("verifyProxy", { name: ret.proxy_name ?? "" }) : t("verifyBody")}
            </p>
            <Button onClick={() => setVerifying(true)} disabled={isSuspended}>
              <KeyRound className="h-4 w-4" aria-hidden />
              {t("verifyTitle")}
            </Button>
            <VerifyPickupDialog ret={ret} open={verifying} onClose={() => setVerifying(false)} />
          </div>
        ) : null}
        {ret.status === "awaiting_payment" ? (
          <div className="space-y-2">
            <p className="text-body-sm text-muted-foreground">{t("awaitingPayment")}</p>
            <PriceBreakdown ret={ret} />
          </div>
        ) : null}
        {ret.status === "preparing" ? (
          <div className="space-y-3 rounded-xl border-2 border-dashed border-primary/40 p-4">
            <p className="flex items-center gap-2 font-medium">
              <Package className="h-4 w-4" aria-hidden />
              {t("packTitle")}
            </p>
            <ol className="list-decimal space-y-1 ps-5 text-body-sm">
              <li>{t("packStep1", { item: request.matched_item?.reference ?? "" })}</li>
              <li>{t("packStep2", { code: request.reference })}</li>
              <li>{t("packStep3")}</li>
            </ol>
            <Button onClick={() => handover.mutate(ret.id)} disabled={handover.isPending || isSuspended}>
              {handover.isPending ? <Spinner /> : <Truck className="h-4 w-4" aria-hidden />}
              {t("handedOver")}
            </Button>
          </div>
        ) : null}
        {ret.status === "in_transit" || ret.status === "completed" ? <Tracking ret={ret} /> : null}
        {ret.status === "completed" && ret.method !== "courier" ? (
          <p className="text-body-sm text-found">
            {t("collectedBy")}: {ret.collected_by_name}
          </p>
        ) : null}
        {ret.method === "courier" && ret.total_amount ? <PriceBreakdown ret={ret} /> : null}
      </CardContent>
    </Card>
  );
}

function Detail({ request }: { request: StaffRequest }) {
  const t = useTranslations("hotelStaff.request");
  const te = useTranslations("hotelEnums");
  const locale = useLocale();
  const { hotelId, isSuspended } = useHotelContext();
  const action = useRequestAction(hotelId, request.id);
  const [approving, setApproving] = React.useState<MatchCandidate | null>(null);
  const [declining, setDeclining] = React.useState(false);
  const open = request.status === "open" || request.status === "waiting";
  const canDecide = open && !isSuspended;
  //  Matching only runs on open requests; a decided one never "thinks".
  const thinking =
    open && (request.processing_status === "pending" || request.processing_status === "embedding");

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2">
        <Link href={ROUTES.staffRequests(hotelId)}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          {t("back")}
        </Link>
      </Button>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-heading-1">{request.title}</h1>
            <RequestStatusBadge status={request.status} />
          </div>
          <p className="text-body-sm text-muted-foreground">
            <bdi className="font-mono">{request.reference}</bdi> · {t("received", { date: formatDateTime(request.created_at, locale) })}
          </p>
        </div>
        {canDecide ? (
          <div className="flex flex-wrap gap-2">
            {request.status === "open" ? (
              <Button variant="outline" onClick={() => action.mutate({ kind: "wait" })} disabled={action.isPending}>
                <Clock className="h-4 w-4" aria-hidden />
                {t("wait")}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setDeclining(true)}>
              <ThumbsDown className="h-4 w-4" aria-hidden />
              {t("decline")}
            </Button>
          </div>
        ) : null}
      </div>

      {request.hotel_return ? <StaffReturnPanel request={request} ret={request.hotel_return} /> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-heading-4">{t("guestTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Fact label={t("bookingName")}>{request.booking_name}</Fact>
                <Fact label={t("bookingReference")}>{request.booking_reference ?? "—"}</Fact>
                <Fact label={t("stayLabel")}>
                  {formatDate(request.check_in, locale)} → {formatDate(request.check_out, locale)}
                </Fact>
                <Fact label={t("roomLabel")}>{request.room_number ?? "—"}</Fact>
                <Fact label={t("areaLabel")}>
                  {request.area ? te(`area.${request.area}`) : "—"}
                  {request.area_detail ? ` · ${request.area_detail}` : ""}
                </Fact>
                <Fact label={t("noticedOn")}>{request.noticed_on ? formatDate(request.noticed_on, locale) : "—"}</Fact>
              </dl>
              <div className="space-y-1 border-t pt-3">
                <p className="text-caption text-muted-foreground">{t("itemLabel")}</p>
                <p className="whitespace-pre-line text-body-sm">{request.description}</p>
                <p className="text-caption text-muted-foreground">
                  {[request.color, request.brand].filter(Boolean).join(" · ")}
                </p>
              </div>
              {request.photos.length ? (
                <div className="flex flex-wrap gap-2">
                  {request.photos.map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                    <img key={url} src={url} alt="" className="h-20 w-20 rounded-lg border object-cover" />
                  ))}
                </div>
              ) : null}
              <div className="rounded-lg border border-premium-ink/25 bg-premium-muted/40 p-3">
                <p className="flex items-center gap-1.5 text-caption font-medium">
                  <Lock className="h-3.5 w-3.5" aria-hidden />
                  {t("secret")}
                </p>
                <p className="text-body-sm">{request.secret_detail}</p>
              </div>
              {request.guest_id_number ? (
                <div className="rounded-lg border p-3">
                  <p className="text-caption font-medium">{t("idNumber")}</p>
                  <bdi dir="ltr" className="text-body-sm font-medium">{request.guest_id_number}</bdi>
                  <p className="text-caption text-muted-foreground">{t("idNumberHint")}</p>
                </div>
              ) : null}
              <div className="space-y-1 text-body-sm">
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                  <bdi dir="ltr">{request.guest_email}</bdi>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                  <bdi dir="ltr">{request.guest_phone}</bdi>
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-heading-4">{t("timeline")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2 border-s ps-4">
                {request.events.map((e, i) => (
                  <li key={i} className="text-body-sm">
                    <p className="font-medium">{te(`event.${e.type}` as "event.submitted")}</p>
                    <p className="text-caption text-muted-foreground">{formatDateTime(e.created_at, locale)}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-heading-3">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden />
              {t("candidatesTitle")}
            </h2>
            {canDecide ? (
              <Button size="sm" variant="ghost" onClick={() => action.mutate({ kind: "rematch" })} disabled={action.isPending}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                {t("rematch")}
              </Button>
            ) : null}
          </div>
          <p className="text-caption text-muted-foreground">{t("candidatesHint")}</p>
          {thinking ? (
            <Card>
              <CardContent className="flex items-center gap-3 p-4 text-body-sm text-muted-foreground">
                <Spinner />
                {t("matching")}
              </CardContent>
            </Card>
          ) : request.candidates.length === 0 ? (
            <EmptyState icon={SearchX} title={t("noCandidatesTitle")} description={t("noCandidatesBody")} />
          ) : (
            request.candidates.map((c) => (
              <CandidateCard
                key={c.id}
                candidate={c}
                canDecide={canDecide && c.status === "suggested"}
                busy={action.isPending}
                onApprove={() => setApproving(c)}
                onDismiss={() => action.mutate({ kind: "dismiss", candidateId: c.id })}
              />
            ))
          )}
        </div>
      </div>
      <ApproveDialog request={request} candidate={approving} onClose={() => setApproving(null)} />
      <DeclineDialog request={request} open={declining} onClose={() => setDeclining(false)} />
    </div>
  );
}

export function RequestDetailView({ requestId }: { requestId: string }) {
  const t = useTranslations("hotelStaff.request");
  const { hotelId } = useHotelContext();
  const { data, isPending, error, refetch } = useHotelRequest(hotelId, requestId);
  if (isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return <EmptyState icon={SearchX} title={t("notFoundTitle")} description={t("notFoundBody")} />;
    }
    return <ErrorState onRetry={() => refetch()} />;
  }
  return <Detail request={data} />;
}
