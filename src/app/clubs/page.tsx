"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { AnimatePresence, motion } from "motion/react";
import { Button, FadeIn, Notice, riseItem, staggerList } from "@/components/motion";
import { Avatar, Icon, PageLoader, Spinner } from "@/components/ui";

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

  if (!user || clubs === null) return <PageLoader />;

  return (
    <div className="space-y-10">
      <FadeIn>
        <h1 className="text-3xl font-semibold tracking-tight">My clubs</h1>
        <p className="mt-1 text-muted">Pick a club to work on its handover, or start a new one.</p>
      </FadeIn>

      {clubs.length === 0 ? (
        <FadeIn delay={0.05} className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <Icon.Users size={22} />
          </span>
          <p className="mt-4 max-w-sm text-muted">
            You&apos;re not in any club yet. Create one below, or open an invite link.
          </p>
        </FadeIn>
      ) : (
        <motion.ul variants={staggerList} initial="hidden" animate="show" className="grid gap-3 sm:grid-cols-2">
          {clubs.map((c) => (
            <motion.li key={c.id} variants={riseItem}>
              <Link
                href={`/clubs/${c.id}`}
                className="card lift group flex items-center gap-4 p-4 hover:border-brand-200"
              >
                <Avatar text={c.name} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-subtle">
                    <span className="truncate">{c.school ?? "No school set"}</span>
                    <span
                      className={`badge ${c.plan === "club" ? "bg-brand-50 text-brand-700" : "bg-zinc-100 text-muted"}`}
                    >
                      {c.plan === "club" ? "PassDown Club" : "Free"}
                    </span>
                  </div>
                </div>
                <Icon.ArrowRight
                  size={18}
                  className="shrink-0 text-subtle transition-transform duration-300 ease-(--ease-out-expo) group-hover:translate-x-1 group-hover:text-brand-600"
                />
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}

      <FadeIn delay={0.1}>
        <form onSubmit={createClub} className="card max-w-md space-y-4 p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Create a club</h2>
            <p className="mt-0.5 text-sm text-subtle">You&apos;ll be the owner and can invite others later.</p>
          </div>
          <div className="space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Club name, e.g. Finance Club"
              aria-label="Club name"
              className="input"
              required
            />
            <input
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              placeholder="School (optional)"
              aria-label="School"
              className="input"
            />
          </div>
          <Button disabled={busy} className="btn btn-primary">
            {busy ? <Spinner /> : <Icon.Plus />}
            {busy ? "Creating…" : "Create club"}
          </Button>
          <AnimatePresence>{error && <Notice>{error}</Notice>}</AnimatePresence>
        </form>
      </FadeIn>
    </div>
  );
}
