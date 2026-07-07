// Tworzy konta testowe (role + biura) przez Supabase Admin API.
// Użycie: node scripts/seed-users.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!serviceKey) {
  console.error("Brak SUPABASE_SERVICE_ROLE_KEY w środowisku.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const WAW = "11111111-1111-1111-1111-111111111111";
const KRK = "22222222-2222-2222-2222-222222222222";

const users = [
  { email: "admin@gls.local",     password: "haslo123", full_name: "Anna Admin",       role: "administrator", office_id: WAW },
  { email: "logistyk@gls.local",  password: "haslo123", full_name: "Lech Logistyk",     role: "logistyk",      office_id: WAW },
  { email: "manager@gls.local",   password: "haslo123", full_name: "Marek Manager",     role: "manager",       office_id: WAW },
  { email: "kurier1@gls.local",   password: "haslo123", full_name: "Krzysztof Kurier",  role: "kurier",        office_id: WAW },
  { email: "kurier2@gls.local",   password: "haslo123", full_name: "Karolina Kurier",   role: "kurier",        office_id: KRK },
  { email: "logistyk2@gls.local", password: "haslo123", full_name: "Lidia Logistyk",    role: "logistyk",      office_id: KRK },
];

async function findUserByEmail(email) {
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email === email);
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

for (const u of users) {
  const existing = await findUserByEmail(u.email);
  const meta = { full_name: u.full_name, role: u.role, office_id: u.office_id };
  if (existing) {
    await admin.auth.admin.updateUserById(existing.id, {
      password: u.password,
      user_metadata: meta,
      email_confirm: true,
    });
    await admin.from("profiles").update({
      full_name: u.full_name, role: u.role, office_id: u.office_id, email: u.email,
    }).eq("id", existing.id);
    console.log(`zaktualizowano: ${u.email} (${u.role})`);
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: meta,
    });
    if (error) { console.error(`błąd ${u.email}:`, error.message); continue; }
    // upewnij się, że profil ma poprawną rolę/biuro (trigger też to ustawia)
    await admin.from("profiles").update({
      full_name: u.full_name, role: u.role, office_id: u.office_id, email: u.email,
    }).eq("id", data.user.id);
    console.log(`utworzono: ${u.email} (${u.role})`);
  }
}

console.log("\nKonta testowe (hasło dla wszystkich: haslo123):");
users.forEach((u) => console.log(`  ${u.role.padEnd(14)} ${u.email}`));
process.exit(0);
