"use client";

import * as React from "react";
import { LogOut, UserMinus, UserPlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/feedback/error-state";
import { Spinner } from "@/components/feedback/loading";
import { PageHeader } from "@/components/shared/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth/hooks/use-session";
import { useRouter } from "@/i18n/navigation";
import { formatDate, initials } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import type { HotelMember } from "@/types/hotel";
import { useAddMember, useHotelMembers, useRemoveMember } from "../hooks/use-hotel-staff";
import { ConfirmDialog } from "./confirm-dialog";
import { useHotelContext } from "./hotel-context";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AddMemberForm() {
  const t = useTranslations("hotelStaff.team");
  const { hotelId } = useHotelContext();
  const add = useAddMember(hotelId);
  const fieldId = React.useId();
  const [email, setEmail] = React.useState("");
  const valid = EMAIL.test(email.trim());

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || add.isPending) return;
    try {
      await add.mutateAsync(email.trim());
      setEmail("");
    } catch {
      //  Reported by the mutation's toast; keep the address to correct it.
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-heading-4">{t("addTitle")}</CardTitle>
        <CardDescription>{t("addBody")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="grid flex-1 gap-2">
            <Label htmlFor={fieldId}>{t("email")}</Label>
            <Input
              id={fieldId}
              type="email"
              dir="ltr"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <Button type="submit" disabled={!valid || add.isPending}>
            {add.isPending ? <Spinner /> : <UserPlus className="h-4 w-4" aria-hidden />}
            {t("add")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function TeamView() {
  const t = useTranslations("hotelStaff.team");
  const tr = useTranslations("hotelEnums.role");
  const locale = useLocale();
  const router = useRouter();
  const { user } = useSession();
  const { hotelId, isOwner, isSuspended } = useHotelContext();
  const { data, isPending, isError, refetch } = useHotelMembers(hotelId);
  const remove = useRemoveMember(hotelId);
  const [target, setTarget] = React.useState<HotelMember | null>(null);
  const leaving = target !== null && target.user_id === user?.id;

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      {isOwner && !isSuspended ? <AddMemberForm /> : null}

      <Card>
        <CardContent className="p-0">
          {isPending ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : isError ? (
            <div className="p-5">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : (
            <ul className="divide-y">
              {data.map((member) => {
                const self = member.user_id === user?.id;
                const canRemove = member.role !== "owner" && (isOwner || self);
                return (
                  <li key={member.user_id} className="flex items-center gap-3 p-4">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback>{initials(member.full_name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body-sm font-medium">
                        {member.full_name}
                        {self ? <span className="text-muted-foreground"> · {t("you")}</span> : null}
                      </p>
                      <p className="truncate text-caption text-muted-foreground" dir="ltr">
                        {member.email}
                      </p>
                    </div>
                    <div className="hidden text-caption text-muted-foreground sm:block">
                      {t("joined", { date: formatDate(member.joined_at, locale) })}
                    </div>
                    <Badge variant={member.role === "owner" ? "default" : "secondary"}>
                      {tr(member.role)}
                    </Badge>
                    {canRemove ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setTarget(member)}
                        aria-label={self ? t("leave") : t("remove", { name: member.full_name })}
                      >
                        {self ? (
                          <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden />
                        ) : (
                          <UserMinus className="h-4 w-4" aria-hidden />
                        )}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title={leaving ? t("leaveTitle") : t("removeTitle", { name: target?.full_name ?? "" })}
        description={leaving ? t("leaveBody") : t("removeBody")}
        confirmLabel={leaving ? t("leave") : t("removeConfirm")}
        destructive
        pending={remove.isPending}
        onConfirm={async () => {
          if (!target) return;
          await remove.mutateAsync(target.user_id);
          if (leaving) router.replace(ROUTES.staffHome);
        }}
      />
    </div>
  );
}
