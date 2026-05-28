"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { LogOut, Menu } from "lucide-react";

type NavItem = {
  label: string;
  href: string;
  icon: React.ReactNode;
};

type MainShellProps = {
  title?: string;
  children: React.ReactNode;
  headerRight?: React.ReactNode;
  appLabel?: string;
  appSubtitle?: string;
  navItems?: NavItem[];
  minimalHeader?: boolean;
  showBottomNav?: boolean;
  expandedSidebar?: boolean;
  desktopSidebarFrom?: "md" | "lg";
};

function UserAvatar({ name, size = "md" }: { name?: string | null; size?: "sm" | "md" }) {
  const initials = name
    ? name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";
  const sz = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold", sz)}>
      {initials}
    </div>
  );
}

function DesktopSidebar({ appLabel, navItems, pathname, alwaysExpanded = false, from = "lg" }: {
  appLabel: string;
  navItems: NavItem[];
  pathname: string;
  alwaysExpanded?: boolean;
  from?: "md" | "lg";
}) {
  const { data: session } = useSession();
  const user = session?.user;
  const [expanded, setExpanded] = React.useState(false);
  const isExpanded = alwaysExpanded || expanded;

  return (
    <aside
      onMouseEnter={() => !alwaysExpanded && setExpanded(true)}
      onMouseLeave={() => !alwaysExpanded && setExpanded(false)}
      className={cn(
        "hidden flex-col h-screen bg-sidebar sticky top-0 overflow-hidden",
        from === "md" ? "md:flex" : "lg:flex",
        "transition-[width] duration-200 ease-in-out",
        isExpanded ? "w-[240px] shadow-ambient" : "w-[64px]"
      )}
    >
      {/* Logo */}
      <div className="flex h-[64px] shrink-0 items-center px-4 gap-3 overflow-hidden">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/LogoCitalo.png" alt="Citalo" className="h-full w-full object-contain" />
        </div>
        <div className={cn("flex flex-col overflow-hidden whitespace-nowrap transition-all duration-150", isExpanded ? "opacity-100 max-w-[160px]" : "opacity-0 max-w-0")}>
          <span className="text-sm font-semibold text-text">Citalo</span>
          <span className="text-[11px] text-text-muted">Gestión de turnos</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="mt-1 flex-1 space-y-1 px-2">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              title={!isExpanded ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium transition-colors overflow-hidden",
                active
                  ? "bg-gradient-to-r from-primary to-primary-container text-primary-foreground shadow-card"
                  : "text-text-muted hover:bg-primary-soft hover:text-text"
              )}
            >
              <span className="h-5 w-5 shrink-0 flex items-center justify-center">{item.icon}</span>
              <span
                className={cn(
                  "whitespace-nowrap transition-all duration-150 overflow-hidden",
                  isExpanded ? "opacity-100 max-w-[160px]" : "opacity-0 max-w-0"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* User + Sign out */}
      <div className="px-2 py-3 space-y-1 overflow-hidden border-t border-border-subtle">
        <div className={cn("flex items-center gap-3 px-2 py-1 overflow-hidden", !isExpanded && "justify-center")}>
          <UserAvatar name={user?.name} />
          <div
            className={cn(
              "min-w-0 flex-1 overflow-hidden whitespace-nowrap transition-all duration-150",
              isExpanded ? "opacity-100 max-w-[140px]" : "opacity-0 max-w-0"
            )}
          >
            <p className="truncate text-xs font-semibold text-text">{user?.name ?? "Usuario"}</p>
            <p className="truncate text-[11px] text-text-muted">{user?.email ?? ""}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ redirect: false }).then(() => { window.location.href = "/"; })}
          title={!isExpanded ? "Cerrar sesión" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-text-muted hover:bg-danger-soft hover:text-danger transition-colors overflow-hidden",
            !isExpanded && "justify-center"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span
            className={cn(
              "whitespace-nowrap transition-all duration-150 overflow-hidden",
              isExpanded ? "opacity-100 max-w-[140px]" : "opacity-0 max-w-0"
            )}
          >
            Cerrar sesión
          </span>
        </button>
      </div>
    </aside>
  );
}

function MobileSidebar({ appLabel, navItems, pathname, open, onOpenChange, desktopFrom = "lg" }: {
  appLabel: string;
  navItems: NavItem[];
  pathname: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  desktopFrom?: "md" | "lg";
}) {
  const { data: session } = useSession();
  const user = session?.user;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <button className={cn("flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-text-muted hover:bg-primary-soft hover:text-text transition-colors", desktopFrom === "md" ? "md:hidden" : "lg:hidden")}>
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle menu</span>
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[240px] bg-sidebar p-0 flex flex-col border-0 shadow-ambient">
        <SheetHeader className="sr-only">
          <SheetTitle>Menú de navegación</SheetTitle>
        </SheetHeader>

        {/* Logo */}
        <div className="flex h-[64px] shrink-0 items-center px-4">
          <Image src="/LogoCitalo.png" alt="Citalo" width={130} height={52} className="object-contain" />
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 px-2 py-3">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onOpenChange(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-gradient-to-r from-primary to-primary-container text-primary-foreground shadow-card"
                    : "text-text-muted hover:bg-primary-soft hover:text-text"
                )}
              >
                <span className="h-5 w-5 shrink-0 flex items-center justify-center">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User + Sign out */}
        <div className="px-2 py-3 space-y-1 border-t border-border-subtle">
          <div className="flex items-center gap-3 px-3 py-1">
            <UserAvatar name={user?.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-text">{user?.name ?? "Usuario"}</p>
              <p className="truncate text-[11px] text-text-muted">{user?.email ?? ""}</p>
            </div>
          </div>
          <button
            onClick={() => signOut({ redirect: false }).then(() => { window.location.href = "/"; })}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-text-muted hover:bg-danger-soft hover:text-danger transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Cerrar sesión
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function MainShell({
  title,
  children,
  headerRight,
  appLabel = "Citalo",
  appSubtitle,
  navItems = [],
  minimalHeader = false,
  showBottomNav = false,
  expandedSidebar = false,
  desktopSidebarFrom = "lg",
}: MainShellProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="flex">
        {/* Sidebar colapsable desktop */}
        <DesktopSidebar appLabel={appLabel} navItems={navItems} pathname={pathname} alwaysExpanded={expandedSidebar} from={desktopSidebarFrom} />

        {/* Contenido + header */}
        <div className="flex min-h-screen flex-1 flex-col min-w-0">

          {minimalHeader ? (
            /* Header minimal — solo mobile menu + avatar, sin título */
            <header className={cn("sticky top-0 z-30 bg-background", desktopSidebarFrom === "md" ? "md:hidden" : "lg:hidden")}>
              <div className="flex h-[52px] items-center justify-between px-4">
                <MobileSidebar appLabel={appLabel} navItems={navItems} pathname={pathname} open={sidebarOpen} onOpenChange={setSidebarOpen} desktopFrom={desktopSidebarFrom} />
                <div className="flex items-center gap-2">
                  {headerRight ?? null}
                  <UserAvatar name={session?.user?.name} size="sm" />
                </div>
              </div>
            </header>
          ) : (
            /* Header normal — con título y subtítulo */
            <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface">
              <div className="flex h-[64px] items-center gap-3 px-4 lg:px-6">
                <MobileSidebar appLabel={appLabel} navItems={navItems} pathname={pathname} open={sidebarOpen} onOpenChange={setSidebarOpen} desktopFrom={desktopSidebarFrom} />
                <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] uppercase tracking-wider text-text-muted">
                      {appSubtitle ?? "Panel"}
                    </span>
                    <h1 className="text-lg font-semibold text-text truncate">
                      {title ?? "Dashboard"}
                    </h1>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {headerRight ?? null}
                    <div className={desktopSidebarFrom === "md" ? "md:hidden" : "lg:hidden"}>
                      <UserAvatar name={session?.user?.name} size="sm" />
                    </div>
                  </div>
                </div>
              </div>
            </header>
          )}

          <main className="flex-1 bg-background">
            <div className={cn("w-full px-4 py-5 md:px-6 lg:px-8", showBottomNav && (desktopSidebarFrom === "md" ? "pb-24 md:pb-8" : "pb-24 lg:pb-8"))}>{children}</div>
          </main>
        </div>
      </div>

      {/* Bottom nav — mobile only */}
      {showBottomNav && navItems.length > 0 && (
        <nav className={cn("fixed bottom-0 left-0 right-0 z-40 flex h-16 items-stretch bg-surface/80 backdrop-blur-xl", desktopSidebarFrom === "md" ? "md:hidden" : "lg:hidden", sidebarOpen && "hidden")} style={{ boxShadow: "0 -1px 0 rgba(26,28,29,0.06)" }}>
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            const isReservar = item.href === "/reservar";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
                  isReservar
                    ? "relative"
                    : active ? "text-primary" : "text-text-muted hover:text-text"
                )}
              >
                {isReservar ? (
                  <span className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition-colors",
                    active ? "bg-primary/90" : "bg-primary"
                  )}>
                    <span className="text-white [&>svg]:h-5 [&>svg]:w-5">{item.icon}</span>
                  </span>
                ) : (
                  <>
                    <span className={cn("transition-colors [&>svg]:h-5 [&>svg]:w-5", active ? "text-primary" : "text-text-muted")}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

