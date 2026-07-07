import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { createClient } from "@/lib/supabase/server";
import { fetchReports, type ReportFilters } from "@/lib/queries";
import { effectiveStatus } from "@/lib/format";
import { STATUS_LABELS, PRIORITY_LABELS, canViewDashboard } from "@/lib/constants";

// Eksport zgłoszeń do pliku Excel (.xlsx) z uwzględnieniem filtrów.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !canViewDashboard(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const filters: ReportFilters = {
    status: sp.get("status") ?? undefined,
    priority: sp.get("priority") ?? undefined,
    office: sp.get("office") ?? undefined,
    courier: sp.get("courier") ?? undefined,
    category: sp.get("category") ?? undefined,
    from: sp.get("from") ?? undefined,
    to: sp.get("to") ?? undefined,
  };

  const reports = await fetchReports(supabase, filters);

  const wb = new ExcelJS.Workbook();
  wb.creator = "System błędów kurierów";
  const ws = wb.addWorksheet("Zgłoszenia");

  ws.columns = [
    { header: "Numer", key: "number", width: 18 },
    { header: "Kategoria", key: "category", width: 26 },
    { header: "Kurier", key: "courier", width: 24 },
    { header: "Biuro", key: "office", width: 18 },
    { header: "Priorytet", key: "priority", width: 12 },
    { header: "Status", key: "status", width: 20 },
    { header: "Opis", key: "description", width: 40 },
    { header: "Utworzono", key: "created", width: 20 },
    { header: "Termin", key: "deadline", width: 20 },
    { header: "Naprawiono", key: "resolved", width: 20 },
  ];
  ws.getRow(1).font = { bold: true };

  for (const r of reports) {
    const eff = effectiveStatus(r.status, r.deadline_at);
    ws.addRow({
      number: r.number,
      category: r.category?.name ?? "",
      courier: r.courier?.full_name ?? r.courier?.email ?? "",
      office: r.office?.name ?? "",
      priority: PRIORITY_LABELS[r.priority],
      status: STATUS_LABELS[eff],
      description: r.description,
      created: new Date(r.created_at).toLocaleString("pl-PL"),
      deadline: new Date(r.deadline_at).toLocaleString("pl-PL"),
      resolved: r.resolved_at ? new Date(r.resolved_at).toLocaleString("pl-PL") : "",
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `zgloszenia_${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
