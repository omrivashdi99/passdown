"use client";

import { useCallback, useEffect, useState } from "react";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";
import { AnimatePresence, motion } from "motion/react";
import { Button, Notice, ProgressBar, quickFade, softSpring } from "@/components/motion";
import { Icon, Spinner } from "@/components/ui";

type Gap = {
  id: string;
  topic: string;
  question: string;
  answer: string | null;
  status: "open" | "answered" | "skipped";
};

export default function GapsTab({ club }: ClubContext) {
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase()
      .from("gap_questions")
      .select("id, topic, question, answer, status")
      .eq("club_id", club.id)
      .order("created_at");
    setGaps((data as Gap[]) ?? []);
  }, [club.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function findGaps() {
    setBusy(true);
    setError("");
    try {
      await callFunction("find-gaps", { club_id: club.id });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }

  async function save(gap: Gap, status: "answered" | "skipped") {
    const answer = status === "answered" ? (drafts[gap.id] ?? gap.answer ?? "").trim() : null;
    if (status === "answered" && !answer) return;
    const { error } = await supabase().from("gap_questions").update({ answer, status }).eq("id", gap.id);
    if (error) return setError(error.message);
    setError("");
    setEditing(null);
    await load();
  }

  // The saved answer stays in the database until a new one is saved.
  function edit(gap: Gap) {
    setDrafts({ ...drafts, [gap.id]: gap.answer ?? "" });
    setEditing(gap.id);
  }

  const open = gaps.filter((g) => g.status === "open");
  const done = gaps.filter((g) => g.status !== "open");

  return (
    <div className="space-y-6">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Icon.Sparkle size={19} />
          </span>
          <p className="text-sm text-muted">
            The AI reads your files and asks about missing information. Your answers are used in the guide and in Ask.
          </p>
        </div>
        <Button onClick={findGaps} disabled={busy} className="btn btn-primary">
          {busy ? <Spinner /> : <Icon.Sparkle />}
          {busy ? "Reading your files…" : gaps.length ? "Find more gaps" : "Find what's missing"}
        </Button>
      </div>

      {gaps.length > 0 && (
        <div className="max-w-sm space-y-1.5">
          <p className="text-sm text-subtle">
            {done.length} of {gaps.length} questions handled
          </p>
          <ProgressBar value={done.length / gaps.length} />
        </div>
      )}
      <AnimatePresence>{error && <Notice>{error}</Notice>}</AnimatePresence>

      {open.length > 0 && (
        <ul className="space-y-3">
          <AnimatePresence initial={false} mode="popLayout">
            {open.map((g, i) => (
              <motion.li
                key={g.id}
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { ...softSpring, delay: Math.min(i, 6) * 0.04 } }}
                exit={{ opacity: 0, scale: 0.96, transition: quickFade }}
                className="card p-5"
              >
                <span className="badge bg-brand-50 text-brand-700 uppercase tracking-wide">{g.topic}</span>
                <p className="mt-2.5 font-medium text-pretty">{g.question}</p>
                <textarea
                  value={drafts[g.id] ?? ""}
                  onChange={(e) => setDrafts({ ...drafts, [g.id]: e.target.value })}
                  rows={2}
                  placeholder="Your answer (no passwords)"
                  aria-label={`Answer: ${g.question}`}
                  className="input mt-3"
                />
                <div className="mt-3 flex gap-2">
                  <Button onClick={() => save(g, "answered")} className="btn btn-primary btn-sm">
                    <Icon.Check size={14} />
                    Save answer
                  </Button>
                  <Button onClick={() => save(g, "skipped")} className="btn btn-ghost btn-sm">
                    Skip
                  </Button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {done.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-semibold text-muted">Answered and skipped</h2>
          <ul className="card divide-y divide-line overflow-hidden">
            <AnimatePresence initial={false}>
              {done.map((g) => (
                <motion.li
                  key={g.id}
                  layout="position"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0, transition: softSpring }}
                  exit={{ opacity: 0, transition: quickFade }}
                  className="flex gap-3 px-4 py-3.5 text-sm"
                >
                  <span
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${
                      g.status === "skipped" ? "bg-zinc-100 text-subtle" : "bg-success-50 text-success-700"
                    }`}
                  >
                    {g.status === "skipped" ? <Icon.X size={11} strokeWidth={2.4} /> : <Icon.Check size={11} strokeWidth={2.6} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{g.question}</p>
                    {editing === g.id ? (
                      <>
                        <textarea
                          value={drafts[g.id] ?? ""}
                          onChange={(e) => setDrafts({ ...drafts, [g.id]: e.target.value })}
                          rows={2}
                          placeholder="Your answer (no passwords)"
                          aria-label={`Answer: ${g.question}`}
                          className="input mt-2"
                          autoFocus
                        />
                        <div className="mt-2 flex gap-2">
                          <Button onClick={() => save(g, "answered")} className="btn btn-primary btn-sm">
                            <Icon.Check size={14} />
                            Save answer
                          </Button>
                          <Button onClick={() => setEditing(null)} className="btn btn-ghost btn-sm">
                            Cancel
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className={`mt-0.5 ${g.status === "skipped" ? "text-subtle italic" : "text-muted"}`}>
                          {g.status === "skipped" ? "Skipped" : g.answer}
                        </p>
                        <button onClick={() => edit(g)} className="link mt-1.5 cursor-pointer text-xs">
                          Edit
                        </button>
                      </>
                    )}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}

      {gaps.length === 0 && !busy && (
        <p className="py-4 text-center text-sm text-subtle">No questions yet. Upload files first, then click the button.</p>
      )}
    </div>
  );
}
