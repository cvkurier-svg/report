import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const supabase = await createClient();

  const { count } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .is("read_at", null);

  return (
    <AppShell
      userId={profile.id}
      fullName={profile.full_name ?? profile.email ?? "Użytkownik"}
      role={profile.role}
      officeName={profile.office?.name ?? "—"}
      unread={count ?? 0}
    >
      {children}
    </AppShell>
  );
}
