"use client";

import * as React from "react";
import {
  ArrowLeft,
  ClipboardList,
  ExternalLink,
  Inbox,
  LayoutGrid,
  PackageCheck,
  Wallet,
  Menu,
  QrCode,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/navigation";
import { isRtl } from "@/i18n/routing";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useHotelContext } from "./hotel-context";

type NavKey = "overview" | "requests" | "register" | "returns" | "earnings" | "team" | "settings";

function Brand() {
  const t = useTranslations("hotelStaff.shell");
  const { membership } = useHotelContext();
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Logo href={ROUTES.staff(membership.hotel.id)} />
      <span className="shrink-0 rounded border px-1.5 py-0.5 text-overline uppercase text-muted-foreground">
        {t("badge")}
      </span>
    </div>
  );
}

function HotelNav({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("hotelStaff.shell");
  const pathname = usePathname();
  const locale = useLocale();
  const { hotelId, membership, isOwner } = useHotelContext();
  const entries: { key: NavKey; href: string; icon: LucideIcon }[] = [
    { key: "overview", href: ROUTES.staff(hotelId), icon: LayoutGrid },
    { key: "requests", href: ROUTES.staffRequests(hotelId), icon: Inbox },
    { key: "register", href: ROUTES.staffRegister(hotelId), icon: ClipboardList },
    { key: "returns", href: ROUTES.staffReturns(hotelId), icon: PackageCheck },
    ...(isOwner
      ? [{ key: "earnings" as const, href: ROUTES.staffEarnings(hotelId), icon: Wallet }]
      : []),
    { key: "team", href: ROUTES.staffTeam(hotelId), icon: Users },
    { key: "settings", href: ROUTES.staffSettings(hotelId), icon: Settings },
  ];
  const isActive = (href: string) =>
    href === ROUTES.staff(hotelId)
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  const verified = membership.hotel.status === "verified";

  return (
    <nav aria-label={t("navLabel")} className="space-y-6">
      <div className="px-3">
        <p className="truncate font-medium">{membership.hotel.name}</p>
        <p className="truncate text-caption text-muted-foreground">{membership.hotel.city}</p>
      </div>
      <ul className="space-y-0.5">
        {entries.map(({ key, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={key}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-3 rounded-md px-3 text-body-sm font-medium transition-colors duration-150 focus-visible:ring-offset-0",
                  active
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {t(`nav.${key}`)}
              </Link>
            </li>
          );
        })}
      </ul>
      {verified ? (
        <div>
          <p className="mb-1.5 px-3 text-overline uppercase text-muted-foreground/80">
            {t("guestsGroup")}
          </p>
          <ul className="space-y-0.5">
            <li>
              <a
                href={`/${locale}${ROUTES.hotelPoster(membership.hotel.slug)}`}
                target="_blank"
                rel="noopener"
                className="flex h-9 items-center gap-3 rounded-md px-3 text-body-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
              >
                <QrCode className="h-4 w-4" aria-hidden />
                {t("poster")}
              </a>
            </li>
            <li>
              <Link
                href={ROUTES.hotel(membership.hotel.slug)}
                onClick={onNavigate}
                className="flex h-9 items-center gap-3 rounded-md px-3 text-body-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                {t("publicPage")}
              </Link>
            </li>
          </ul>
        </div>
      ) : null}
    </nav>
  );
}

function BackToApp({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("hotelStaff.shell");
  return (
    <Link
      href={ROUTES.dashboard}
      onClick={onNavigate}
      className="group flex h-9 items-center gap-3 rounded-md px-3 text-body-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:ring-offset-0"
    >
      <ArrowLeft
        className="h-4 w-4 transition-transform ltr:group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5"
        aria-hidden
      />
      {t("backToApp")}
    </Link>
  );
}

/** The hotel desk's frame: a sidebar from `lg`, a sheet below — like the admin console. */
export function HotelShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("hotelStaff.shell");
  const locale = useLocale();
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-e bg-card/60 lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b px-5">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <HotelNav />
        </div>
        <div className="border-t p-3">
          <BackToApp />
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b px-4 surface-blur lg:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label={t("openNav")}>
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side={isRtl(locale) ? "right" : "left"}
              className="flex w-72 flex-col gap-0 p-0"
            >
              <div className="flex h-16 items-center border-b px-5">
                <SheetTitle className="sr-only">{t("navLabel")}</SheetTitle>
                <Brand />
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-5">
                <HotelNav onNavigate={close} />
              </div>
              <div className="border-t p-3">
                <BackToApp onNavigate={close} />
              </div>
            </SheetContent>
          </Sheet>
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="ms-auto flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[72rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
