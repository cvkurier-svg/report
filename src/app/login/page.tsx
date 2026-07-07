"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PackageCheck } from "lucide-react";

const DEMO_ACCOUNTS = [
  { role: "Administrator", email: "admin@gls.local" },
  { role: "Logistyk", email: "logistyk@gls.local" },
  { role: "Manager", email: "manager@gls.local" },
  { role: "Kurier", email: "kurier1@gls.local" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("Nieprawidłowy e-mail lub hasło.");
      setLoading(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <PackageCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">System błędów kurierów</h1>
          <p className="text-sm text-slate-500">Zaloguj się, aby kontynuować</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
              placeholder="jan.kowalski@firma.pl"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Hasło</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? "Logowanie…" : "Zaloguj się"}
          </button>
        </form>

        <div className="mt-4 rounded-xl border border-slate-200 bg-white/60 p-4 text-xs text-slate-500">
          <p className="mb-2 font-medium text-slate-600">Konta demonstracyjne (hasło: haslo123)</p>
          <div className="grid grid-cols-2 gap-1">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword("haslo123");
                }}
                className="rounded-md px-2 py-1 text-left hover:bg-slate-100"
              >
                <span className="font-medium text-slate-700">{a.role}</span>
                <br />
                <span className="text-slate-400">{a.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
