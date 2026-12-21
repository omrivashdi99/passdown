"use client";

import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";
import { AnimatePresence, motion } from "motion/react";
import { Button, Notice, quickFade, softSpring } from "@/components/motion";
import { Icon, PageLoader, Spinner } from "@/components/ui";

type Guide = { id: string; content_md: string; created_at: string };

export default function GuideTab({ club }: ClubContext) {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase()
      .from("guides")
      .select("id, content_md, created_at")
      .eq("club_id", club.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setGuide(data as Guide | null);
    setLoaded(true);
  }, [club.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      await callFunction("generate-guide", { club_id: club.id });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }

  if (!loaded) return <PageLoader />;

  const canRegenerate = club.plan === "club" || !guide;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button onClick={generate} disabled={busy || !canRegenerate} className="btn btn-primary">
          {busy ? <Spinner /> : guide ? <Icon.Refresh /> : <Icon.Sparkle />}
          {busy ? "Writing the guide… (about 30 seconds)" : guide ? "Regenerate guide" : "Generate handover guide"}
        </Button>
        {guide && !busy && (
          <Button onClick={() => window.print()} className="btn btn-secondary">
            <Icon.File />
            Download PDF
          </Button>
        )}
        {guide && (
          <span className="text-sm text-subtle">Last generated {new Date(guide.created_at).toLocaleString()}</span>
        )}
        {!canRegenerate && (
          <span className="inline-flex items-center gap-1.5 text-sm text-warning-700">
            <Icon.Lock size={14} />
            Free clubs get one guide. Upgrade on the Billing tab to regenerate.
          </span>
        )}
      </div>
      <AnimatePresence>{error && <Notice>{error}</Notice>}</AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {busy ? (
          <motion.div
            key="writing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: quickFade }}
            className="card space-y-3 p-6 sm:p-8"
            aria-hidden="true"
          >
            <div className="skeleton h-7 w-2/3" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-11/12" />
            <div className="skeleton h-4 w-4/5" />
            <div className="skeleton mt-6 h-5 w-1/3" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-5/6" />
          </motion.div>
        ) : guide ? (
          <motion.article
            key={guide.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: softSpring }}
            exit={{ opacity: 0, transition: quickFade }}
            className="guide card p-6 sm:p-10"
          >
            <ReactMarkdown>{guide.content_md}</ReactMarkdown>
          </motion.article>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: quickFade }}
            className="card flex flex-col items-center px-6 py-12 text-center"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <Icon.Book size={22} />
            </span>
            <p className="mt-4 max-w-sm text-muted">
              No guide yet. Upload your files and answer the gap questions first, then generate the guide.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
