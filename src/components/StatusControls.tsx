"use client";

import { useState, useTransition } from "react";
import { updateStatus } from "@/app/(app)/reports/actions";
import { STATUS_LABELS, type ReportStatus, type UserRole } from "@/lib/constants";
import { CheckCircle2 } from "lucide-react";

export function StatusControls({
  reportId,
  current,
  role,
}: {
  reportId: string;
  current: ReportStatus;
  role: UserRole;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function change(status: ReportStatus) {
    setError(null);
    startTransition(async () => {
      try {
        await updateStatus(reportId, status);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Błąd zmiany statusu.");
      }
    });
  }

  // Kurier: może jedynie oznaczyć jako naprawione
  if (role === "kurier") {
    if (current === "naprawione") {
      return <p className="text-sm text-green-600">Zgłoszenie oznaczone jako naprawione.</p>;
    }
    return (
      <div>
        <button
          onClick={() => change("naprawione")}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" />
          Oznacz jako naprawione
        </button>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  const options: ReportStatus[] = ["nowe", "w_trakcie", "naprawione"];
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((s) => (
          <button
            key={s}
            onClick={() => change(s)}
            disabled={pending || current === s}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed ${
              current === s
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-300 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
