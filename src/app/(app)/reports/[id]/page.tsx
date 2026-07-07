import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Building2, User, Tag, FileText, Paperclip, History } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { effectiveStatus, formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { PriorityBadge } from "@/components/PriorityBadge";
import { CountdownTimer } from "@/components/CountdownTimer";
import { StatusControls } from "@/components/StatusControls";
import { CommentForm } from "@/components/CommentForm";
import { AttachmentForm } from "@/components/AttachmentForm";
import type { ReportStatus, ReportPriority } from "@/lib/constants";

type ReportDetail = {
  id: string;
  number: string;
  title: string | null;
  description: string;
  priority: ReportPriority;
  status: ReportStatus;
  deadline_at: string;
  created_at: string;
  resolved_at: string | null;
  courier: { full_name: string | null; email: string | null } | null;
  creator: { full_name: string | null; email: string | null } | null;
  office: { id: string; name: string } | null;
  category: { name: string; correction_hours: number } | null;
};

const HISTORY_LABELS: Record<string, string> = {
  created: "Utworzono zgłoszenie",
  status_changed: "Zmieniono status",
  updated: "Zaktualizowano dane",
  comment_added: "Dodano komentarz",
  attachment_added: "Dodano załącznik",
};

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: reportRaw } = await supabase
    .from("reports")
    .select(
      "*, courier:profiles!reports_courier_id_fkey(id, full_name, email), " +
        "creator:profiles!reports_created_by_fkey(id, full_name, email), " +
        "office:offices(id, name), category:categories(id, name, correction_hours)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!reportRaw) notFound();
  const report = reportRaw as unknown as ReportDetail;

  const [{ data: comments }, { data: attachments }, { data: history }] = await Promise.all([
    supabase
      .from("comments")
      .select("*, author:profiles(id, full_name, email)")
      .eq("report_id", id)
      .order("created_at", { ascending: true }),
    supabase.from("attachments").select("*").eq("report_id", id).order("created_at"),
    supabase
      .from("report_history")
      .select("*, actor:profiles(id, full_name, email)")
      .eq("report_id", id)
      .order("created_at", { ascending: false }),
  ]);

  // podpisane linki do pobrania załączników
  const signed = new Map<string, string>();
  for (const a of attachments ?? []) {
    const { data } = await supabase.storage
      .from("attachments")
      .createSignedUrl(a.storage_path, 3600);
    if (data?.signedUrl) signed.set(a.id, data.signedUrl);
  }

  const eff = effectiveStatus(report.status as ReportStatus, report.deadline_at);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link href="/reports" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" />
        Powrót do listy
      </Link>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Kolumna główna */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold text-slate-400">{report.number}</p>
                <h1 className="text-lg font-semibold text-slate-900">
                  {report.title || report.category?.name}
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={report.priority} />
                <StatusBadge status={eff} />
              </div>
            </div>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{report.description}</p>
          </div>

          {/* Komentarze */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
              <FileText className="h-4 w-4" /> Komentarze ({comments?.length ?? 0})
            </h2>
            <div className="mb-4 space-y-3">
              {(comments ?? []).length === 0 && (
                <p className="text-sm text-slate-400">Brak komentarzy.</p>
              )}
              {(comments ?? []).map((c) => (
                <div key={c.id} className="rounded-lg bg-slate-50 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700">
                      {c.author?.full_name ?? c.author?.email ?? "—"}
                    </span>
                    <span className="text-xs text-slate-400">{formatDateTime(c.created_at)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-slate-700">{c.body}</p>
                </div>
              ))}
            </div>
            <CommentForm reportId={report.id} />
          </div>

          {/* Załączniki */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Paperclip className="h-4 w-4" /> Załączniki ({attachments?.length ?? 0})
            </h2>
            <div className="mb-4 space-y-2">
              {(attachments ?? []).length === 0 && (
                <p className="text-sm text-slate-400">Brak załączników.</p>
              )}
              {(attachments ?? []).map((a) => (
                <a
                  key={a.id}
                  href={signed.get(a.id) ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                    {a.file_name}
                  </span>
                  <span className="text-xs text-slate-400">
                    {a.size_bytes ? `${Math.round(a.size_bytes / 1024)} KB` : ""}
                  </span>
                </a>
              ))}
            </div>
            <AttachmentForm reportId={report.id} />
          </div>
        </div>

        {/* Panel boczny */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
              <Clock className="h-4 w-4 text-slate-400" />
              <CountdownTimer
                deadlineAt={report.deadline_at}
                resolved={report.status === "naprawione"}
              />
            </div>
            <dl className="space-y-2 text-sm">
              <Row icon={<Tag className="h-4 w-4" />} label="Kategoria" value={report.category?.name} />
              <Row icon={<User className="h-4 w-4" />} label="Kurier" value={report.courier?.full_name ?? report.courier?.email} />
              <Row icon={<Building2 className="h-4 w-4" />} label="Biuro" value={report.office?.name} />
              <Row icon={<Clock className="h-4 w-4" />} label="Termin" value={formatDateTime(report.deadline_at)} />
              <Row icon={<FileText className="h-4 w-4" />} label="Utworzono" value={formatDateTime(report.created_at)} />
              <Row icon={<User className="h-4 w-4" />} label="Zgłaszający" value={report.creator?.full_name ?? report.creator?.email ?? "—"} />
              {report.resolved_at && (
                <Row icon={<Clock className="h-4 w-4" />} label="Naprawiono" value={formatDateTime(report.resolved_at)} />
              )}
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">Zmiana statusu</h2>
            <StatusControls reportId={report.id} current={eff} role={profile.role} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
              <History className="h-4 w-4" /> Historia zmian
            </h2>
            <ol className="space-y-3">
              {(history ?? []).map((h) => (
                <li key={h.id} className="border-l-2 border-slate-200 pl-3">
                  <p className="text-sm font-medium text-slate-700">
                    {HISTORY_LABELS[h.action] ?? h.action}
                  </p>
                  <p className="text-xs text-slate-400">
                    {h.actor?.full_name ?? h.actor?.email ?? "System"} · {formatDateTime(h.created_at)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="flex items-center gap-1.5 text-slate-400">
        {icon}
        {label}
      </dt>
      <dd className="text-right font-medium text-slate-700">{value ?? "—"}</dd>
    </div>
  );
}
