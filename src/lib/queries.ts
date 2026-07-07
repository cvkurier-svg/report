import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";
import { effectiveStatus } from "./format";
import type { ReportPriority, ReportStatus } from "./constants";

export type ReportRow = {
  id: string;
  number: string;
  title: string | null;
  description: string;
  priority: ReportPriority;
  status: ReportStatus;
  deadline_at: string;
  created_at: string;
  resolved_at: string | null;
  courier: { id: string; full_name: string | null; email: string | null } | null;
  office: { id: string; name: string } | null;
  category: { id: string; name: string; correction_hours: number } | null;
};

export type ReportFilters = {
  status?: string;
  priority?: string;
  office?: string;
  courier?: string;
  category?: string;
  from?: string;
  to?: string;
};

const SELECT =
  "id, number, title, description, priority, status, deadline_at, created_at, resolved_at, " +
  "courier:profiles!reports_courier_id_fkey(id, full_name, email), " +
  "office:offices(id, name), category:categories(id, name, correction_hours)";

// Pobiera zgłoszenia z filtrami. Filtr statusu stosowany jest na "statusie efektywnym"
// (po terminie -> przeterminowane), aby lista i liczniki były zawsze aktualne.
export async function fetchReports(
  supabase: SupabaseClient<Database>,
  filters: ReportFilters = {},
): Promise<ReportRow[]> {
  let query = supabase.from("reports").select(SELECT).order("created_at", { ascending: false });

  if (filters.priority) query = query.eq("priority", filters.priority as ReportPriority);
  if (filters.office) query = query.eq("office_id", filters.office);
  if (filters.courier) query = query.eq("courier_id", filters.courier);
  if (filters.category) query = query.eq("category_id", filters.category);
  if (filters.from) query = query.gte("created_at", `${filters.from}T00:00:00`);
  if (filters.to) query = query.lte("created_at", `${filters.to}T23:59:59`);

  const { data, error } = await query.limit(500);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as ReportRow[];

  if (filters.status) {
    return rows.filter((r) => effectiveStatus(r.status, r.deadline_at) === filters.status);
  }
  return rows;
}
