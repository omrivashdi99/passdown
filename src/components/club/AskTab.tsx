"use client";

import { useCallback, useEffect, useState } from "react";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";

type Message = { question: string; answer?: string; sources?: string[]; error?: string };

const FREE_QUESTIONS_PER_MONTH = 10;

export default function AskTab({ club }: ClubContext) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(0);

  const loadUsage = useCallback(async () => {
    const { data } = await supabase()
      .from("usage")
      .select("questions_asked")
      .eq("club_id", club.id)
      .eq("year_month", new Date().toISOString().slice(0, 7))
      .maybeSingle();
    setUsed(data?.questions_asked ?? 0);
  }, [club.id]);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setQuestion("");
    setBusy(true);
    setMessages((m) => [...m, { question: q }]);
    let reply: Message;
    try {
      const data = await callFunction<{ answer: string; sources: string[] }>("ask", { club_id: club.id, question: q });
      reply = { question: q, answer: data.answer, sources: data.sources };
    } catch (err) {
      reply = { question: q, error: err instanceof Error ? err.message : String(err) };
    }
    setMessages((m) => [...m.slice(0, -1), reply]);
    setBusy(false);
    loadUsage();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-500">
        Ask anything about the club. Answers come only from your files and gap answers, and name their source.
        {club.plan === "free" && ` ${Math.max(0, FREE_QUESTIONS_PER_MONTH - used)} of ${FREE_QUESTIONS_PER_MONTH} free questions left this month.`}
      </p>

      <ul className="space-y-4">
        {messages.map((m, i) => (
          <li key={i} className="space-y-2">
            <div className="ml-auto w-fit max-w-[85%] rounded-lg bg-indigo-600 px-4 py-2 text-white">{m.question}</div>
            <div className="w-fit max-w-[85%] rounded-lg border border-zinc-200 bg-white px-4 py-2">
              {m.error ? (
                <span className="text-red-600">{m.error}</span>
              ) : m.answer === undefined ? (
                <span className="text-zinc-400">Searching your files…</span>
              ) : (
                <>
                  <p className="whitespace-pre-wrap">{m.answer}</p>
                  {m.sources && m.sources.length > 0 && (
                    <p className="mt-2 text-xs text-zinc-500">Sources: {m.sources.join(", ")}</p>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={ask} className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="How much did we spend on the October event?"
          className="flex-1 rounded border border-zinc-300 px-3 py-2"
        />
        <button
          disabled={busy || !question.trim()}
          className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
