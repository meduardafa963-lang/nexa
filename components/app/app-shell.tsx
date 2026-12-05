"use client";

import {
  BadgeCheck,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  CalendarDays,
  Compass,
  Crown,
  FileText,
  FolderKanban,
  Home,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { logoutAction } from "@/app/actions/auth";
import { Logo, LogoMark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/lib/constants/domain";
import { cn } from "@/lib/utils";

const primaryNav = [
  { href: "/inicio", label: "Início", icon: Home },
  { href: "/explorar", label: "Explorar", icon: Compass },
  { href: "/calendario", label: "Calendário", icon: CalendarDays },
  { href: "/comunidades", label: "Comunidades", icon: Users },
  { href: "/projetos", label: "Projetos", icon: FolderKanban },
  { href: "/oportunidades", label: "Oportunidades", icon: Briefcase },
  { href: "/instituicoes", label: "Instituições", icon: Building2 },
  { href: "/nexa-ai", label: "NEXA AI", icon: Sparkles },
  { href: "/desenvolvimento", label: "Meu desenvolvimento", icon: TrendingUp },
  { href: "/curriculo", label: "Currículo", icon: FileText },
  { href: "/perfil", label: "Meu perfil", icon: UserRound },
];

const secondaryNav = [
  { href: "/notificacoes", label: "Notificações", icon: Bell },
  { href: "/salvos", label: "Publicações salvas", icon: Bookmark },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
  { href: "/ajuda", label: "Central de ajuda", icon: LifeBuoy },
  { href: "/premium", label: "Área Premium", icon: Crown },
];

const mobileNav = primaryNav.slice(0, 5);

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: typeof Home;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-[0.625rem] px-3 py-2.5 text-[13.5px] transition-colors",
        active
          ? "bg-primary-soft font-medium text-primary"
          : "text-ink-soft hover:bg-surface-muted hover:text-ink",
      )}
    >
      <Icon
        className={cn("size-[17px] shrink-0", active ? "text-primary" : "text-ink-faint group-hover:text-ink-soft")}
        aria-hidden
      />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export type ShellUser = {
  displayName: string;
  email: string;
  accountType: string;
  isPlatformAdmin: boolean;
};

export function AppShell({
  user,
  unreadCount = 0,
  children,
}: {
  user: ShellUser;
  unreadCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Only teachers hold `competency.validate`; the page re-checks on the server.
  const nav =
    user.accountType === "TEACHER"
      ? [
          ...primaryNav,
          { href: "/validacoes", label: "Validações", icon: BadgeCheck },
        ]
      : primaryNav;

  const accountNavBase =
    user.accountType === "COMPANY" || user.accountType === "UNIVERSITY"
      ? [
          ...secondaryNav,
          { href: "/oportunidades/gerenciar", label: "Minha organização", icon: Building2 },
        ]
      : secondaryNav;

  const accountNav = user.isPlatformAdmin
    ? [
        ...accountNavBase,
        { href: "/admin/organizacoes", label: "Organizações", icon: Building2 },
        { href: "/moderacao", label: "Moderação", icon: ShieldAlert },
      ]
    : accountNavBase;

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const roleLabel =
    ACCOUNT_TYPE_LABELS[user.accountType as AccountType] ?? "Conta NEXA";

  const sidebarBody = (onNavigate?: () => void) => (
    <>
      <div className="px-5 pt-5 pb-4">
        <Logo href="/inicio" />
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6" aria-label="Navegação do painel">
        <div className="space-y-1">
          <p className="px-3 pb-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-ink-faint uppercase">
            Principal
          </p>
          {nav.map((item) => (
            <NavLink
              key={item.href}
              {...item}
              active={isActive(pathname, item.href)}
              onNavigate={onNavigate}
            />
          ))}
        </div>
        <div className="space-y-1">
          <p className="px-3 pb-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-ink-faint uppercase">
            Conta
          </p>
          {accountNav.map((item) => (
            <NavLink
              key={item.href}
              {...item}
              active={isActive(pathname, item.href)}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </nav>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-[0.625rem] px-2 py-2">
          <Avatar name={user.displayName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium text-ink">{user.displayName}</p>
            <p className="truncate text-[11px] text-ink-faint">{roleLabel}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Encerrar sessão"
              aria-label="Encerrar sessão"
              className="inline-flex size-8 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-surface-muted hover:text-danger"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-line bg-surface/70 backdrop-blur lg:flex">
        {sidebarBody()}
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-[#120c2b]/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="absolute inset-y-0 left-0 flex w-[288px] max-w-[85vw] flex-col border-r border-line bg-surface shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Fechar menu"
              className="absolute top-4 right-3 inline-flex size-8 items-center justify-center rounded-full text-ink-soft hover:bg-surface-muted"
            >
              <X className="size-4" aria-hidden />
            </button>
            {sidebarBody(() => setDrawerOpen(false))}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={drawerOpen}
              className="inline-flex size-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink lg:hidden"
            >
              <Menu className="size-[18px]" aria-hidden />
            </button>

            <div className="lg:hidden">
              <LogoMark />
            </div>

            <div className="ml-auto flex items-center gap-1">
              <Link
                href="/notificacoes"
                aria-label={
                  unreadCount > 0
                    ? `Notificações (${unreadCount} não lidas)`
                    : "Notificações"
                }
                className="relative inline-flex size-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <Bell className="size-[18px]" aria-hidden />
                {unreadCount > 0 ? (
                  <span
                    aria-hidden
                    className="absolute top-1.5 right-1.5 size-2 rounded-full bg-danger ring-2 ring-canvas"
                  />
                ) : null}
              </Link>
              <ThemeToggle />
              <Link
                href="/perfil"
                aria-label="Meu perfil"
                className="ml-1 rounded-full ring-offset-2 ring-offset-canvas hover:ring-2 hover:ring-line-strong"
              >
                <Avatar name={user.displayName} size="sm" />
              </Link>
            </div>
          </div>
        </header>

        <main id="conteudo" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 lg:pb-12">
          {children}
        </main>
      </div>

      <nav
        aria-label="Navegação rápida"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {mobileNav.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1 px-1 py-2.5 text-[10.5px] transition-colors",
                    active ? "text-primary" : "text-ink-faint hover:text-ink-soft",
                  )}
                >
                  <Icon className="size-[19px]" aria-hidden />
                  <span className="max-w-full truncate">{label === "Meu desenvolvimento" ? "Desenvolvimento" : label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
