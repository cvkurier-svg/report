import type { ReportStatus } from "./constants";

// Status wyświetlany na bieżąco: jeśli nienaprawione i po terminie -> przeterminowane.
export function effectiveStatus(status: ReportStatus, deadlineAt: string): ReportStatus {
  if (status === "naprawione") return "naprawione";
  if (new Date(deadlineAt).getTime() < Date.now()) return "przeterminowane";
  return status;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// Rozkłada pozostały czas na dni/godziny/minuty/sekundy.
export function remaining(deadlineAt: string, now: number = Date.now()) {
  const diffMs = new Date(deadlineAt).getTime() - now;
  const overdue = diffMs < 0;
  const abs = Math.abs(diffMs);
  const days = Math.floor(abs / 86_400_000);
  const hours = Math.floor((abs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((abs % 3_600_000) / 60_000);
  const seconds = Math.floor((abs % 60_000) / 1000);
  return { overdue, days, hours, minutes, seconds };
}
