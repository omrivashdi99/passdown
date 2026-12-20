"use client";

import { useCallback, useEffect, useState } from "react";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";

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

  async function save(gap: Gap, status: "answered" | "skipped" | "open") {
    const answer = status === "answered" ? (drafts[gap.id] ?? gap.answer ?? "").trim() : null;
    if (status === "answered" && !answer) return;
    const { error } = await supabase().from("gap_questions").update({ answer, status }).eq("id", gap.id);
    if (error) return setError(error.message);
    await load();
  }

  const open = gaps.filter((g) => g.status === "open");
  const done = gaps.filter((g) => g.status !== "open");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={findGaps}
          disabled={busy}
          className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {busy ? "Reading your files…" : gaps.length ? "Find more gaps" : "Find what's missing"}
        </button>
        <p className="text-sm text-zinc-500">
          The AI reads your files and asks about missing information. Your answers are used in the guide and in Ask.
        </p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}

      {open.length > 0 && (
        <ul className="space-y-3">
          {open.map((g) => (
            <li key={g.id} className="rounded-lg border border-zinc-200 bg-white p-4">
              <div className="text-xs font-semibold uppercase text-indigo-600">{g.topic}</div>
              <p className="mt-1 font-medium">{g.question}</p>
              <textarea
                value={drafts[g.id] ?? ""}
                onChange={(e) => setDrafts({ ...drafts, [g.id]: e.target.value })}
                rows={2}
                placeholder="Your answer (no passwords)"
                className="mt-2 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
              />
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => save(g, "answered")}
                  className="rounded bg-indigo-600 px-3 py-1 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save answer
                </button>
                <button onClick={() => save(g, "skipped")} className="rounded px-3 py-1 text-sm text-zinc-600 hover:bg-zinc-100">
                  Skip
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <div>
          <h2 className="mb-2 font-semibold">Answered and skipped</h2>
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
            {done.map((g) => (
              <li key={g.id} className="px-4 py-3 text-sm">
                <p className="font-medium">{g.question}</p>
                <p className={g.status === "skipped" ? "italic text-zinc-400" : "text-zinc-700"}>
                  {g.status === "skipped" ? "Skipped" : g.answer}
                </p>
                <button onClick={() => save(g, "open")} className="mt-1 text-xs text-indigo-700 hover:underline">
                  Edit
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {gaps.length === 0 && !busy && <p className="text-zinc-500">No questions yet. Upload files first, then click the button.</p>}
    </div>
  );
}
