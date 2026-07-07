import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dispatchPendingEmails } from "@/lib/email";

// Zadanie cykliczne: oznacza przeterminowane, wysyła przypomnienia (24h) i e-maile.
// Wywoływać np. z Vercel Cron / zewnętrznego schedulera z nagłówkiem Authorization: Bearer <CRON_SECRET>.
async function run(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  const provided = request.nextUrl.searchParams.get("secret");
  if (secret && auth !== `Bearer ${secret}` && provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: overdue } = await admin.rpc("mark_overdue_reports");
  const { data: reminders } = await admin.rpc("send_deadline_reminders", { p_hours: 24 });
  const emails = await dispatchPendingEmails(200);

  return NextResponse.json({
    ok: true,
    overdue_marked: overdue ?? 0,
    reminders_sent: reminders ?? 0,
    emails_dispatched: emails,
  });
}

export async function GET(request: NextRequest) {
  return run(request);
}
export async function POST(request: NextRequest) {
  return run(request);
}
