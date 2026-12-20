"use client";

import { useCallback, useEffect, useState } from "react";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";
import { AnimatePresence, motion } from "motion/react";
import { Button, ProgressBar, quickFade, softSpring, TypingDots } from "@/components/motion";
import { Icon, Spinner } from "@/components/ui";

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

  const left = Math.max(0, FREE_QUESTIONS_PER_MONTH - used);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-xl text-sm text-muted">
          Ask anything about the club. Answers come only from your files and gap answers, and name their source.
        </p>
        {club.plan === "free" && (
          <div className="w-full shrink-0 space-y-1.5 sm:w-56">
            <p className="text-xs text-subtle">
              {left} of {FREE_QUESTIONS_PER_MONTH} free questions left this month.
            </p>
            <ProgressBar value={left / FREE_QUESTIONS_PER_MONTH} tone={left === 0 ? "warning" : "brand"} />
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="min-h-[260px] space-y-5 p-4 sm:p-6">
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center py-10 text-center"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <Icon.Chat size={22} />
              </span>
              <p className="mt-4 font-medium">Ask your club&apos;s files a question</p>
              <p className="mt-1 max-w-sm text-sm text-subtle">
                For example: &ldquo;Who is our faculty advisor?&rdquo; or &ldquo;What did we pay for the venue last year?&rdquo;
              </p>
            </motion.div>
          )}

          <ul className="space-y-5" aria-live="polite">
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0, transition: softSpring }}
                  className="space-y-2"
                >
                  <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-[15px] text-white shadow-xs">
                    {m.question}
                  </div>
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1, transition: { ...softSpring, delay: 0.08 } }}
                    style={{ transformOrigin: "left top" }}
                    className="w-fit max-w-[90%] rounded-2xl rounded-bl-md border border-line bg-canvas px-4 py-2.5 text-[15px]"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {m.error ? (
                        <motion.span
                          key="error"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-start gap-2 text-danger-700"
                        >
                          <Icon.Alert size={16} className="mt-0.5 shrink-0" />
                          {m.error}
                        </motion.span>
                      ) : m.answer === undefined ? (
                        <motion.span
                          key="loading"
                          exit={{ opacity: 0, transition: quickFade }}
                          className="flex items-center gap-2.5 text-subtle"
                        >
                          <TypingDots className="text-brand-500" />
                          <span className="text-sm">Searching your files…</span>
                        </motion.span>
                      ) : (
                        <motion.div
                          key="answer"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0, transition: softSpring }}
                        >
                          <p className="whitespace-pre-wrap leading-relaxed">{m.answer}</p>
                          {m.sources && m.sources.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              <span className="text-xs text-subtle">Sources:</span>
                              {m.sources.map((src) => (
                                <span
                                  key={src}
                                  className="inline-flex max-w-full items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs text-muted ring-1 ring-line"
                                >
                                  <Icon.File size={12} className="shrink-0" />
                                  <span className="truncate">{src}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>

        <form onSubmit={ask} className="flex gap-2 border-t border-line bg-canvas/60 p-3">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="How much did we spend on the October event?"
            aria-label="Your question"
            className="input flex-1"
          />
          <Button disabled={busy || !question.trim()} className="btn btn-primary" aria-label="Ask">
            {busy ? <Spinner /> : <Icon.Send />}
            <span className="hidden sm:inline">Ask</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
