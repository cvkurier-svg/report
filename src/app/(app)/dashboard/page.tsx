import { redirect } from "next/navigation";
import { FileSpreadsheet, AlertTriangle, Timer, CheckCircle2, Inbox } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchReports, type ReportFilters } from "@/lib/queries";
import { canViewDashboard, STATUS_LABELS, STATUS_STYLES, STATUSES, type ReportStatus } from "@/lib/constants";
import { effectiveStatus } from "@/lib/format";
import { ReportsFilters } from "@/components/ReportsFilters";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const profile = await requireProfile();
  if (!canViewDashboard(profile.role)) redirect("/reports");

  const supabase = await createClient();
  const filters = (await searchParams) as ReportFilters;

  // Utrwal przeterminowane statusy (best-effort) – ich i tak liczymy efektywnie.
  try {
    await createAdminClient().rpc("mark_overdue_reports");
  } catch {
    /* pomijamy błędy zadania w tle */
  }

  const [reports, offices, categories, couriers] = await Promise.all([
    fetchReports(supabase, filters),
    supabase.from("offices").select("id, name").order("name"),
    supabase.from("categories").select("id, name").order("name"),
    supabase.from("profiles").select("id, full_name, email").eq("role", "kurier").order("full_name"),
  ]);

  // Liczniki wg statusu efektywnego
  const counts: Record<ReportStatus, number> = {
    nowe: 0, w_trakcie: 0, naprawione: 0, przeterminowane: 0,
  };
  const byCourier = new Map<string, { name: string; count: number; overdue: number }>();
  const byOffice = new Map<string, { name: string; count: number }>();
  let repairMsSum = 0;
  let repairCount = 0;

  for (const r of reports) {
    const eff = effectiveStatus(r.status, r.deadline_at);
    counts[eff]++;

    const cName = r.courier?.full_name ?? r.courier?.email ?? "—";
    const cKey = r.courier?.id ?? "none";
    const c = byCourier.get(cKey) ?? { name: cName, count: 0, overdue: 0 };
    c.count++;
    if (eff === "przeterminowane") c.overdue++;
    byCourier.set(cKey, c);

    const oName = r.office?.name ?? "—";
    const oKey = r.office?.id ?? "none";
    const o = byOffice.get(oKey) ?? { name: oName, count: 0 };
    o.count++;
    byOffice.set(oKey, o);

    if (r.status === "naprawione" && r.resolved_at) {
      repairMsSum += new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime();
      repairCount++;
    }
  }

  const avgRepairHours = repairCount > 0 ? repairMsSum / repairCount / 3_600_000 : 0;
  const total = reports.length;

  const courierRanking = [...byCourier.values()].sort((a, b) => b.count - a.count).slice(0, 8);
  const officeRanking = [...byOffice.values()].sort((a, b) => b.count - a.count);
  const maxCourier = Math.max(1, ...courierRanking.map((c) => c.count));
  const maxOffice = Math.max(1, ...officeRanking.map((o) => o.count));

  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v) as [string, string][],
  ).toString();

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Przegląd zgłoszeń i raporty</p>
        </div>
        <a
          href={`/api/export${exportQuery ? `?${exportQuery}` : ""}`}
          className="inline-flex items-center gap-2 rounded-lg border border-green-600 bg-green-50 px-3.5 py-2 text-sm font-medium text-green-700 hover:bg-green-100"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Eksport do Excela
        </a>
      </div>

      <ReportsFilters
        offices={(offices.data ?? []).map((o) => ({ id: o.id, label: o.name }))}
        categories={(categories.data ?? []).map((c) => ({ id: c.id, label: c.name }))}
        couriers={(couriers.data ?? []).map((c) => ({ id: c.id, label: c.full_name ?? c.email ?? "—" }))}
      />

      {/* Karty statusów */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Wszystkie" value={total} icon={<Inbox className="h-5 w-5" />} tone="bg-slate-100 text-slate-700" />
        {STATUSES.map((s) => (
          <StatCard
            key={s}
            label={STATUS_LABELS[s]}
            value={counts[s]}
            icon={
              s === "przeterminowane" ? <AlertTriangle className="h-5 w-5" /> :
              s === "naprawione" ? <CheckCircle2 className="h-5 w-5" /> :
              <Timer className="h-5 w-5" />
            }
            tone={STATUS_STYLES[s].badge}
          />
        ))}
      </div>

      {/* Raporty */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Średni czas naprawy</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {repairCount > 0 ? `${avgRepairHours.toFixed(1)} h` : "—"}
          </p>
          <p className="text-xs text-slate-400">na podstawie {repairCount} naprawionych</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Zgłoszenia po terminie</p>
          <p className="mt-1 text-2xl font-semibold text-red-600">{counts.przeterminowane}</p>
          <p className="text-xs text-slate-400">
            {total > 0 ? `${((counts.przeterminowane / total) * 100).toFixed(0)}% wszystkich` : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Skuteczność napraw</p>
          <p className="mt-1 text-2xl font-semibold text-green-600">
            {total > 0 ? `${((counts.naprawione / total) * 100).toFixed(0)}%` : "—"}
          </p>
          <p className="text-xs text-slate-400">{counts.naprawione} naprawionych</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Ranking kurierów */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">Ranking kurierów (liczba błędów)</h2>
          <div className="space-y-2.5">
            {courierRanking.length === 0 && <p className="text-sm text-slate-400">Brak danych.</p>}
            {courierRanking.map((c) => (
              <div key={c.name}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-slate-700">{c.name}</span>
                  <span className="text-slate-500">
                    {c.count}
                    {c.overdue > 0 && <span className="ml-1 text-red-500">({c.overdue} po term.)</span>}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-slate-800" style={{ width: `${(c.count / maxCourier) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ranking oddziałów */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">Ranking oddziałów (liczba błędów)</h2>
          <div className="space-y-2.5">
            {officeRanking.length === 0 && <p className="text-sm text-slate-400">Brak danych.</p>}
            {officeRanking.map((o) => (
              <div key={o.name}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-slate-700">{o.name}</span>
                  <span className="text-slate-500">{o.count}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-blue-600" style={{ width: `${(o.count / maxOffice) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label, value, icon, tone,
}: {
  label: string; value: number; icon: React.ReactNode; tone: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className={`mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
        {icon}
      </div>
      <p className="text-2xl font-semibold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
