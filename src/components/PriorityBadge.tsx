import { PRIORITY_LABELS, PRIORITY_STYLES, type ReportPriority } from "@/lib/constants";

export function PriorityBadge({ priority }: { priority: ReportPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
