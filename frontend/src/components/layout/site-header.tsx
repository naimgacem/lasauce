"use client";

import * as React from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { Menu, Plus } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { NavLink } from "@/components/layout/nav-link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSession } from "@/features/auth/hooks/use-session";
import { loginWithNext, ROUTES } from "@/lib/routes";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";


const NAV = [
  { href: ROUTES.lost, key: "lostItems" },
  { href: ROUTES.found, key: "foundItems" },
  { href: ROUTES.search, key: "search" },
  { href: ROUTES.hotels, key: "hotels" },
] as const;

/** Public shell header — marketing nav, auth-aware right side. */
export function SiteHeader() {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const { isAuthed } = useSession();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const reportHref = isAuthed ? ROUTES.report : loginWithNext(ROUTES.report);

  return (
    <header className="sticky top-0 z-40 w-full border-b surface-blur">
      <div className="container flex h-16 items-center gap-6">
        <Logo />

        <nav className="hidden items-center md:flex" aria-label={t("mainNav")}>
          {NAV.map((link) => (
            <NavLink key={link.href} href={link.href} active={isActive(link.href)}>
              {t(link.key)}
            </NavLink>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1 sm:gap-2">
          <LanguageSwitcher />
          <ThemeToggle />

          {isAuthed ? (
            <>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="hidden sm:inline-flex"
              >
                <Link href={ROUTES.dashboard}>{t("dashboard")}</Link>
              </Button>
              <UserMenu />
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="hidden sm:inline-flex"
              >
                <Link href={ROUTES.login}>{tc("signIn")}</Link>
              </Button>
              <Button size="sm" asChild className="hidden sm:inline-flex">
                <Link href={reportHref}>
                  <Plus className="h-4 w-4" />
                  {tc("reportItem")}
                </Link>
              </Button>
            </>
          )}

          {/* Mobile: the public shell had no navigation at all before this. */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label={t("openMenu")}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <SheetHeader>
                <SheetTitle>{t("menuTitle")}</SheetTitle>
              </SheetHeader>

              <nav className="mt-8 flex flex-col gap-1" aria-label={t("mobileNav")}>
                {NAV.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "flex min-h-touch items-center rounded-lg px-3 text-body font-medium transition-colors",
                      isActive(link.href)
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    {t(link.key)}
                  </Link>
                ))}
              </nav>

              <div className="mt-8 flex flex-col gap-2 border-t pt-6">
                <Button asChild onClick={() => setMenuOpen(false)}>
                  <Link href={reportHref}>
                    <Plus className="h-4 w-4" />
                    {tc("reportItem")}
                  </Link>
                </Button>
                {!isAuthed ? (
                  <Button
                    variant="outline"
                    asChild
                    onClick={() => setMenuOpen(false)}
                  >
                    <Link href={ROUTES.login}>{tc("signIn")}</Link>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    asChild
                    onClick={() => setMenuOpen(false)}
                  >
                    <Link href={ROUTES.dashboard}>{t("dashboard")}</Link>
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
