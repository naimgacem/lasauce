"use client";

import { Link } from "@/i18n/navigation";
import { Building2, LogOut, ShieldCheck, User as UserIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMyHotels } from "@/features/hotels/hooks/use-hotel-staff";
import { ROUTES } from "@/lib/routes";

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function UserMenu() {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const { user, isAdmin } = useSession();
  const logout = useLogout();
  //  Most people belong to no hotel: the entry appears only for staff.
  const { data: hotels } = useMyHotels();

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0">
          <Avatar>
            <AvatarImage src={user.avatar_url ?? undefined} alt={user.full_name} />
            <AvatarFallback>
              {initials(user.full_name) || <UserIcon className="h-4 w-4" />}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-0.5">
            <p className="text-sm font-medium">{user.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={ROUTES.profile} className="cursor-pointer">
            <UserIcon className="h-4 w-4" />
            {t("profile")}
          </Link>
        </DropdownMenuItem>
        {hotels?.length ? (
          <DropdownMenuItem asChild>
            <Link href={ROUTES.staffHome} className="cursor-pointer">
              <Building2 className="h-4 w-4" />
              {t("myHotel")}
            </Link>
          </DropdownMenuItem>
        ) : null}
        {/* Only the entry is hidden from everyone else; the console itself is
            guarded, and every endpoint behind it checks the role. */}
        {isAdmin ? (
          <DropdownMenuItem asChild>
            <Link href={ROUTES.admin} className="cursor-pointer">
              <ShieldCheck className="h-4 w-4" />
              {t("admin")}
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logout.mutate()} disabled={logout.isPending}>
          <LogOut className="h-4 w-4" />
          {tc("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
