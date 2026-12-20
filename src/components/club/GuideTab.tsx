"use client";

import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";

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

  if (!loaded) return <p className="text-zinc-500">Loading…</p>;

  const canRegenerate = club.plan === "club" || !guide;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={generate}
          disabled={busy || !canRegenerate}
          className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {busy ? "Writing the guide… (about 30 seconds)" : guide ? "Regenerate guide" : "Generate handover guide"}
        </button>
        {guide && (
          <span className="text-sm text-zinc-500">Last generated {new Date(guide.created_at).toLocaleString()}</span>
        )}
        {!canRegenerate && (
          <span className="text-sm text-amber-700">Free clubs get one guide. Upgrade on the Billing tab to regenerate.</span>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}

      {guide ? (
        <article className="guide rounded-lg border border-zinc-200 bg-white p-6">
          <ReactMarkdown>{guide.content_md}</ReactMarkdown>
        </article>
      ) : (
        <p className="text-zinc-500">
          No guide yet. Upload your files and answer the gap questions first, then generate the guide.
        </p>
      )}
    </div>
  );
}
