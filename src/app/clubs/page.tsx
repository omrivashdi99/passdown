"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

type Club = { id: string; name: string; school: string | null; plan: string };

export default function ClubsPage() {
  const router = useRouter();
  const { user } = useUser();
  const [clubs, setClubs] = useState<Club[] | null>(null);
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("clubs").select("id, name, school, plan").order("created_at");
    if (error) setError(error.message);
    setClubs(data ?? []);
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  async function createClub(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError("");
    const { data, error } = await supabase()
      .from("clubs")
      .insert({ name: name.trim(), school: school.trim() || null })
      .select("id")
      .single();
    setBusy(false);
    if (error) return setError(error.message);
    router.push(`/clubs/${data.id}`);
  }

  if (!user || clubs === null) return <p className="text-zinc-500">Loading…</p>;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">My clubs</h1>

      {clubs.length === 0 ? (
        <p className="text-zinc-600">You&apos;re not in any club yet. Create one below, or open an invite link.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {clubs.map((c) => (
            <li key={c.id}>
              <Link
                href={`/clubs/${c.id}`}
                className="block rounded-lg border border-zinc-200 bg-white p-4 hover:border-indigo-400"
              >
                <div className="font-semibold">{c.name}</div>
                <div className="text-sm text-zinc-500">
                  {c.school ?? "No school set"} · {c.plan === "club" ? "PassDown Club" : "Free"}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={createClub} className="max-w-md space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="font-semibold">Create a club</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Club name, e.g. Finance Club"
          className="w-full rounded border border-zinc-300 px-3 py-2"
          required
        />
        <input
          value={school}
          onChange={(e) => setSchool(e.target.value)}
          placeholder="School (optional)"
          className="w-full rounded border border-zinc-300 px-3 py-2"
        />
        <button
          disabled={busy}
          className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {busy ? "Creating…" : "Create club"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </div>
  );
}
