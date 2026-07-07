import Link from "next/link";
import { Bell } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";

export default async function NotificationsPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(100);

  // oznacz jako przeczytane
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", profile.id)
    .is("read_at", null);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Powiadomienia</h1>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {(notifications ?? []).length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-slate-400">Brak powiadomień.</p>
        )}
        {(notifications ?? []).map((n) => {
          const inner = (
            <div className="flex items-start gap-3 px-4 py-3">
              <div
                className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  n.read_at ? "bg-slate-100 text-slate-400" : "bg-slate-900 text-white"
                }`}
              >
                <Bell className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-800">{n.title}</p>
                {n.body && <p className="truncate text-sm text-slate-500">{n.body}</p>}
                <p className="mt-0.5 text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
              </div>
            </div>
          );
          return n.report_id ? (
            <Link
              key={n.id}
              href={`/reports/${n.report_id}`}
              className="block border-b border-slate-100 transition last:border-0 hover:bg-slate-50"
            >
              {inner}
            </Link>
          ) : (
            <div key={n.id} className="border-b border-slate-100 last:border-0">
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}
