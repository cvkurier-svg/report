import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchReports, type ReportFilters } from "@/lib/queries";
import { canManageReports, canCreateReports } from "@/lib/constants";
import { effectiveStatus } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { PriorityBadge } from "@/components/PriorityBadge";
import { CountdownTimer } from "@/components/CountdownTimer";
import { ReportsFilters } from "@/components/ReportsFilters";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const profile = await requireProfile();
  const supabase = await createClient();
  const filters = (await searchParams) as ReportFilters;

  const [reports, offices, categories, couriers] = await Promise.all([
    fetchReports(supabase, filters),
    supabase.from("offices").select("id, name").order("name"),
    supabase.from("categories").select("id, name").order("name"),
    supabase.from("profiles").select("id, full_name, email").eq("role", "kurier").order("full_name"),
  ]);

  const manager = canManageReports(profile.role);

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Zgłoszenia</h1>
          <p className="text-sm text-slate-500">
            {manager ? "Wszystkie zgłoszenia błędów" : "Twoje zgłoszenia błędów"}
          </p>
        </div>
        {canCreateReports(profile.role) && (
          <Link
            href="/reports/new"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <PlusCircle className="h-4 w-4" />
            Nowe zgłoszenie
          </Link>
        )}
      </div>

      {manager && (
        <ReportsFilters
          offices={(offices.data ?? []).map((o) => ({ id: o.id, label: o.name }))}
          categories={(categories.data ?? []).map((c) => ({ id: c.id, label: c.name }))}
          couriers={(couriers.data ?? []).map((c) => ({
            id: c.id,
            label: c.full_name ?? c.email ?? "—",
          }))}
        />
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="hidden grid-cols-12 gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-slate-400 md:grid">
          <div className="col-span-2">Numer</div>
          <div className="col-span-3">Kategoria / Kurier</div>
          <div className="col-span-2">Biuro</div>
          <div className="col-span-2">Priorytet</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1 text-right">Termin</div>
        </div>

        {reports.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-slate-400">Brak zgłoszeń.</p>
        )}

        {reports.map((r) => {
          const eff = effectiveStatus(r.status, r.deadline_at);
          return (
            <Link
              key={r.id}
              href={`/reports/${r.id}`}
              className="grid grid-cols-1 gap-2 border-b border-slate-100 px-4 py-3 text-sm transition last:border-0 hover:bg-slate-50 md:grid-cols-12 md:items-center"
            >
              <div className="col-span-2 font-mono text-xs font-semibold text-slate-700">
                {r.number}
              </div>
              <div className="col-span-3">
                <p className="font-medium text-slate-800">{r.category?.name}</p>
                <p className="text-xs text-slate-400">
                  {r.courier?.full_name ?? r.courier?.email ?? "—"}
                </p>
              </div>
              <div className="col-span-2 text-slate-600">{r.office?.name}</div>
              <div className="col-span-2">
                <PriorityBadge priority={r.priority} />
              </div>
              <div className="col-span-2">
                <StatusBadge status={eff} />
              </div>
              <div className="col-span-1 text-right">
                <CountdownTimer
                  deadlineAt={r.deadline_at}
                  resolved={r.status === "naprawione"}
                  compact
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
