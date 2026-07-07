"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { dispatchPendingEmails } from "@/lib/email";
import type { ReportPriority, ReportStatus } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";

type ReportInsert = Database["public"]["Tables"]["reports"]["Insert"];

async function flushEmails() {
  try {
    await dispatchPendingEmails();
  } catch (err) {
    console.error("dispatchPendingEmails:", err);
  }
}

export async function createReport(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const courier_id = String(formData.get("courier_id") ?? "");
  const office_id = String(formData.get("office_id") ?? "");
  const category_id = String(formData.get("category_id") ?? "");
  const title = String(formData.get("title") ?? "").trim() || null;
  const description = String(formData.get("description") ?? "").trim();
  const priority = String(formData.get("priority") ?? "sredni") as ReportPriority;

  if (!courier_id || !office_id || !category_id || !description) {
    throw new Error("Uzupełnij wszystkie wymagane pola.");
  }

  // number + deadline_at ustawia trigger w bazie (stąd rzutowanie na typ Insert)
  const payload = {
    courier_id,
    office_id,
    category_id,
    title,
    description,
    priority,
    created_by: user.id,
  } as unknown as ReportInsert;

  const { data, error } = await supabase
    .from("reports")
    .insert(payload)
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  await flushEmails();
  revalidatePath("/reports");
  revalidatePath("/dashboard");
  redirect(`/reports/${data.id}`);
}

export async function updateStatus(reportId: string, status: ReportStatus) {
  const supabase = await createClient();
  const { error } = await supabase.from("reports").update({ status }).eq("id", reportId);
  if (error) throw new Error(error.message);

  await flushEmails();
  revalidatePath(`/reports/${reportId}`);
  revalidatePath("/reports");
  revalidatePath("/dashboard");
}

export async function addComment(reportId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;

  const { error } = await supabase
    .from("comments")
    .insert({ report_id: reportId, author_id: user.id, body });
  if (error) throw new Error(error.message);

  await flushEmails();
  revalidatePath(`/reports/${reportId}`);
}

export async function addAttachment(reportId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;

  const path = `${reportId}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
  const { error: uploadError } = await supabase.storage
    .from("attachments")
    .upload(path, file, { contentType: file.type || undefined });
  if (uploadError) throw new Error(uploadError.message);

  const { error } = await supabase.from("attachments").insert({
    report_id: reportId,
    uploaded_by: user.id,
    storage_path: path,
    file_name: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/reports/${reportId}`);
}
