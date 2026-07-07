"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createReport } from "@/app/(app)/reports/actions";
import { PRIORITIES, PRIORITY_LABELS } from "@/lib/constants";

type Office = { id: string; name: string };
type Category = { id: string; name: string; correction_hours: number };
type Courier = { id: string; full_name: string | null; email: string | null; office_id: string | null };

export function NewReportForm({
  offices,
  categories,
  couriers,
  defaultOffice,
}: {
  offices: Office[];
  categories: Category[];
  couriers: Courier[];
  defaultOffice: string;
}) {
  const router = useRouter();
  const [office, setOffice] = useState(defaultOffice || offices[0]?.id || "");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCouriers = useMemo(
    () => couriers.filter((c) => !office || c.office_id === office || !c.office_id),
    [couriers, office],
  );

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const input =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200";

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    try {
      await createReport(formData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wystąpił błąd.");
      setPending(false);
    }
  }

  return (
    <form action={onSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Biuro *</label>
          <select name="office_id" required value={office} onChange={(e) => setOffice(e.target.value)} className={input}>
            {offices.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Kurier *</label>
          <select name="courier_id" required className={input} defaultValue="">
            <option value="" disabled>Wybierz kuriera</option>
            {filteredCouriers.map((c) => (
              <option key={c.id} value={c.id}>{c.full_name ?? c.email}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Kategoria *</label>
          <select name="category_id" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={input}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.correction_hours}h)</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Priorytet *</label>
          <select name="priority" required defaultValue="sredni" className={input}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Tytuł</label>
        <input name="title" className={input} placeholder="Krótki opis problemu (opcjonalnie)" />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Opis błędu *</label>
        <textarea name="description" required rows={4} className={input} placeholder="Opisz szczegółowo błąd…" />
      </div>

      {selectedCategory && (
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Termin poprawy zostanie ustawiony automatycznie na{" "}
          <span className="font-medium text-slate-800">{selectedCategory.correction_hours} godz.</span>{" "}
          od utworzenia zgłoszenia.
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
          Anuluj
        </button>
        <button type="submit" disabled={pending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60">
          {pending ? "Zapisywanie…" : "Utwórz zgłoszenie"}
        </button>
      </div>
    </form>
  );
}
