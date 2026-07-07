import "server-only";
import nodemailer from "nodemailer";
import { createAdminClient } from "./supabase/admin";

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!process.env.SMTP_HOST) return null;
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return transporter;
}

// Wysyła e-maile dla powiadomień jeszcze niewysłanych i oznacza je jako wysłane.
// Wywoływane po akcjach (fire-and-forget) oraz przez zadanie cykliczne.
export async function dispatchPendingEmails(limit = 50): Promise<number> {
  const tx = getTransporter();
  const admin = createAdminClient();

  const { data: pending } = await admin
    .from("notifications")
    .select("id, title, body, report_id, user_id")
    .eq("email_sent", false)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (!pending || pending.length === 0) return 0;

  const userIds = [...new Set(pending.map((n) => n.user_id))];
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, email, full_name")
    .in("id", userIds);
  const emailById = new Map((profiles ?? []).map((p) => [p.id, p]));

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000";
  const sentIds: string[] = [];

  for (const n of pending) {
    const recipient = emailById.get(n.user_id);
    if (recipient?.email && tx) {
      const link = n.report_id ? `${appUrl}/reports/${n.report_id}` : appUrl;
      try {
        await tx.sendMail({
          from: process.env.EMAIL_FROM ?? "noreply@example.com",
          to: recipient.email,
          subject: n.title,
          text: `${n.body ?? ""}\n\nSzczegóły: ${link}`,
          html: `<p>${n.body ?? ""}</p><p><a href="${link}">Otwórz zgłoszenie</a></p>`,
        });
      } catch (err) {
        console.error("Błąd wysyłki e-mail:", err);
        continue;
      }
    }
    // Oznaczamy jako wysłane także gdy brak SMTP/adresu — powiadomienie w aplikacji pozostaje.
    sentIds.push(n.id);
  }

  if (sentIds.length > 0) {
    await admin.from("notifications").update({ email_sent: true }).in("id", sentIds);
  }
  return sentIds.length;
}
