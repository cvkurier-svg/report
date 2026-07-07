"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { STATUSES, PRIORITIES, STATUS_LABELS, PRIORITY_LABELS } from "@/lib/constants";

type Option = { id: string; label: string };

export function ReportsFilters({
  offices,
  categories,
  couriers,
  showOfficeCourier = true,
}: {
  offices: Option[];
  categories: Option[];
  couriers: Option[];
  showOfficeCourier?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  }

  const select =
    "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-slate-500";

  const has = [...params.keys()].some((k) =>
    ["status", "priority", "office", "courier", "category", "from", "to"].includes(k),
  );

  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-3 lg:grid-cols-6">
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500">Status</label>
        <select className={select} value={params.get("status") ?? ""} onChange={(e) => update("status", e.target.value)}>
          <option value="">Wszystkie</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500">Priorytet</label>
        <select className={select} value={params.get("priority") ?? ""} onChange={(e) => update("priority", e.target.value)}>
          <option value="">Wszystkie</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
          ))}
        </select>
      </div>
      {showOfficeCourier && (
        <>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Biuro</label>
            <select className={select} value={params.get("office") ?? ""} onChange={(e) => update("office", e.target.value)}>
              <option value="">Wszystkie</option>
              {offices.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Kurier</label>
            <select className={select} value={params.get("courier") ?? ""} onChange={(e) => update("courier", e.target.value)}>
              <option value="">Wszyscy</option>
              {couriers.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
        </>
      )}
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500">Kategoria</label>
        <select className={select} value={params.get("category") ?? ""} onChange={(e) => update("category", e.target.value)}>
          <option value="">Wszystkie</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500">Od daty</label>
        <input type="date" className={select} value={params.get("from") ?? ""} onChange={(e) => update("from", e.target.value)} />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500">Do daty</label>
        <input type="date" className={select} value={params.get("to") ?? ""} onChange={(e) => update("to", e.target.value)} />
      </div>
      {has && (
        <div className="col-span-2 flex items-end md:col-span-3 lg:col-span-6">
          <button
            onClick={() => router.push(pathname)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
          >
            Wyczyść filtry
          </button>
        </div>
      )}
    </div>
  );
}
