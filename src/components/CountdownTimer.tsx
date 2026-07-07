"use client";

import { useEffect, useState } from "react";
import { remaining } from "@/lib/format";

// Licznik odliczający czas do terminu, aktualizowany co sekundę.
export function CountdownTimer({
  deadlineAt,
  resolved = false,
  compact = false,
}: {
  deadlineAt: string;
  resolved?: boolean;
  compact?: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (resolved) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [resolved]);

  if (resolved) {
    return <span className="text-xs font-medium text-green-600">Zakończone</span>;
  }

  const { overdue, days, hours, minutes, seconds } = remaining(deadlineAt, now);
  const pad = (n: number) => String(n).padStart(2, "0");

  const color = overdue
    ? "text-red-600"
    : days === 0 && hours < 24
      ? "text-amber-600"
      : "text-slate-700";

  return (
    <span className={`tabular text-xs font-semibold ${color}`}>
      {overdue ? "Po terminie o " : ""}
      {days > 0 && `${days}d `}
      {pad(hours)}:{pad(minutes)}:{pad(seconds)}
      {!overdue && !compact && " do terminu"}
    </span>
  );
}
