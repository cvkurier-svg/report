import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { canCreateReports } from "@/lib/constants";
import { NewReportForm } from "@/components/NewReportForm";

export default async function NewReportPage() {
  const profile = await requireProfile();
  if (!canCreateReports(profile.role)) redirect("/reports");

  const supabase = await createClient();
  const [offices, categories, couriers] = await Promise.all([
    supabase.from("offices").select("id, name").order("name"),
    supabase.from("categories").select("id, name, correction_hours").order("name"),
    supabase
      .from("profiles")
      .select("id, full_name, email, office_id")
      .eq("role", "kurier")
      .order("full_name"),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Nowe zgłoszenie błędu</h1>
        <p className="text-sm text-slate-500">
          Termin poprawy zostanie wyliczony automatycznie na podstawie kategorii.
        </p>
      </div>
      <NewReportForm
        offices={offices.data ?? []}
        categories={categories.data ?? []}
        couriers={couriers.data ?? []}
        defaultOffice={profile.office_id ?? ""}
      />
    </div>
  );
}
