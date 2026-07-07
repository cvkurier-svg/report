import type { Database } from "./supabase/database.types";

export type UserRole = Database["public"]["Enums"]["user_role"];
export type ReportStatus = Database["public"]["Enums"]["report_status"];
export type ReportPriority = Database["public"]["Enums"]["report_priority"];

export const ROLE_LABELS: Record<UserRole, string> = {
  administrator: "Administrator",
  logistyk: "Logistyk",
  kurier: "Kurier",
  manager: "Manager",
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  nowe: "Nowe",
  w_trakcie: "W trakcie poprawy",
  naprawione: "Naprawione",
  przeterminowane: "Przeterminowane",
};

// Kolory wg wymagań: Nowe=pomarańczowy, W trakcie=żółty, Naprawione=zielony, Przeterminowane=czerwony
export const STATUS_STYLES: Record<ReportStatus, { badge: string; dot: string }> = {
  nowe: { badge: "bg-orange-100 text-orange-800 border-orange-200", dot: "bg-orange-500" },
  w_trakcie: { badge: "bg-yellow-100 text-yellow-800 border-yellow-200", dot: "bg-yellow-500" },
  naprawione: { badge: "bg-green-100 text-green-800 border-green-200", dot: "bg-green-500" },
  przeterminowane: { badge: "bg-red-100 text-red-800 border-red-200", dot: "bg-red-500" },
};

export const PRIORITY_LABELS: Record<ReportPriority, string> = {
  niski: "Niski",
  sredni: "Średni",
  wysoki: "Wysoki",
  krytyczny: "Krytyczny",
};

export const PRIORITY_STYLES: Record<ReportPriority, string> = {
  niski: "bg-slate-100 text-slate-700 border-slate-200",
  sredni: "bg-blue-100 text-blue-800 border-blue-200",
  wysoki: "bg-amber-100 text-amber-800 border-amber-200",
  krytyczny: "bg-red-100 text-red-800 border-red-200",
};

export const STATUSES: ReportStatus[] = ["nowe", "w_trakcie", "naprawione", "przeterminowane"];
export const PRIORITIES: ReportPriority[] = ["niski", "sredni", "wysoki", "krytyczny"];

export function canManageReports(role: UserRole | undefined | null): boolean {
  return role === "administrator" || role === "logistyk" || role === "manager";
}

export function canCreateReports(role: UserRole | undefined | null): boolean {
  return role === "administrator" || role === "logistyk";
}

export function canViewDashboard(role: UserRole | undefined | null): boolean {
  return role === "administrator" || role === "manager" || role === "logistyk";
}
