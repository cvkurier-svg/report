"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListChecks,
  PlusCircle,
  Bell,
  Menu,
  X,
  PackageCheck,
  LogOut,
} from "lucide-react";
import { ROLE_LABELS, canViewDashboard, canCreateReports, type UserRole } from "@/lib/constants";
import { NotificationBell } from "./NotificationBell";
import { logout } from "@/app/actions";

type NavItem = { href: string; label: string; icon: React.ElementType };

export function AppShell({
  children,
  userId,
  fullName,
  role,
  officeName,
  unread,
}: {
  children: React.ReactNode;
  userId: string;
  fullName: string;
  role: UserRole;
  officeName: string;
  unread: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const items: NavItem[] = [
    ...(canViewDashboard(role)
      ? [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }]
      : []),
    { href: "/reports", label: "Zgłoszenia", icon: ListChecks },
    ...(canCreateReports(role)
      ? [{ href: "/reports/new", label: "Nowe zgłoszenie", icon: PlusCircle }]
      : []),
    { href: "/notifications", label: "Powiadomienia", icon: Bell },
  ];

  const isActive = (href: string) =>
    href === "/reports" ? pathname === "/reports" : pathname.startsWith(href);

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
          <PackageCheck className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-slate-900">Błędy kurierów</p>
          <p className="text-xs text-slate-400">System zgłoszeń</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive(item.href)
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 rounded-lg bg-slate-50 px-3 py-2">
          <p className="truncate text-sm font-medium text-slate-800">{fullName}</p>
          <p className="text-xs text-slate-400">
            {ROLE_LABELS[role]} · {officeName}
          </p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Wyloguj
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Sidebar desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        {SidebarContent}
      </aside>

      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-white shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-6">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden text-sm text-slate-400 lg:block">
            Zalogowano jako <span className="font-medium text-slate-600">{ROLE_LABELS[role]}</span>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell userId={userId} initialUnread={unread} />
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {open && (
        <button
          onClick={() => setOpen(false)}
          className="fixed right-4 top-4 z-50 rounded-lg bg-white p-2 shadow lg:hidden"
          aria-label="Zamknij"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
