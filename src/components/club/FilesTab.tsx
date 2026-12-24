"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";
import { AnimatePresence, motion } from "motion/react";
import { Button, Notice, ProgressBar, quickFade, softSpring, spring } from "@/components/motion";
import { Icon, Spinner } from "@/components/ui";

type Doc = {
  id: string;
  filename: string;
  status: "processing" | "ready" | "failed";
  error: string | null;
  storage_path: string;
  created_at: string;
};

const ACCEPT = ".pdf,.docx,.xlsx,.xls,.csv,.txt,.md";
const FREE_FILE_LIMIT = 3;
const STUCK_AFTER_MS = 3 * 60 * 1000; // longer than reading a file should take

const STATUS_STYLE: Record<Doc["status"], string> = {
  processing: "bg-warning-50 text-warning-700 ring-1 ring-warning-600/15",
  ready: "bg-success-50 text-success-700 ring-1 ring-success-600/15",
  failed: "bg-danger-50 text-danger-700 ring-1 ring-danger-600/15",
};

function StatusBadge({ status }: { status: Doc["status"] }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={status}
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1, transition: spring }}
        exit={{ opacity: 0, scale: 0.85, transition: quickFade }}
        className={`badge ${STATUS_STYLE[status]}`}
      >
        {status === "processing" ? (
          <Spinner size={11} />
        ) : status === "ready" ? (
          <Icon.Check size={11} strokeWidth={2.6} />
        ) : (
          <Icon.Alert size={11} strokeWidth={2.4} />
        )}
        {status === "processing" ? "Processing" : status === "ready" ? "Ready" : "Failed"}
      </motion.span>
    </AnimatePresence>
  );
}

export default function FilesTab({ club, isOwner }: ClubContext) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState<string[]>([]);
  const [now, setNow] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data } = await supabase()
      .from("documents")
      .select("id, filename, status, error, storage_path, created_at")
      .eq("club_id", club.id)
      .order("created_at");
    setDocs((data as Doc[]) ?? []);
    setNow(Date.now());
  }, [club.id]);

  useEffect(() => {
    load();
  }, [load]);

  // Refresh while any file is still processing.
  useEffect(() => {
    if (!docs.some((d) => d.status === "processing")) return;
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [docs, load]);

  async function process(documentId: string) {
    try {
      await callFunction("process-document", { document_id: documentId });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    await load();
  }

  async function retry(documentId: string) {
    setError("");
    setRetrying((ids) => [...ids, documentId]);
    await process(documentId);
    setRetrying((ids) => ids.filter((id) => id !== documentId));
  }

  const isStuck = (d: Doc) => d.status === "processing" && now - new Date(d.created_at).getTime() > STUCK_AFTER_MS;

  async function upload(files: FileList | File[]) {
    setError("");
    setBusy(true);
    for (const file of Array.from(files)) {
      const id = crypto.randomUUID();
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `${club.id}/${id}-${safeName}`;

      // 1. Add the row first: the database enforces the free-plan file limit here.
      const { error: rowError } = await supabase().from("documents").insert({
        id,
        club_id: club.id,
        storage_path: path,
        filename: file.name,
        mime_type: file.type || null,
      });
      if (rowError) {
        setError(
          rowError.message.includes("FREE_LIMIT_FILES")
            ? "Free clubs can upload up to 3 files. Upgrade on the Billing tab for unlimited files."
            : rowError.message,
        );
        break;
      }

      // 2. Upload the file to private storage.
      const { error: uploadError } = await supabase().storage.from("club-files").upload(path, file);
      if (uploadError) {
        await supabase().from("documents").delete().eq("id", id);
        setError(`${file.name}: ${uploadError.message}`);
        continue;
      }

      await load();
      // 3. Read it, split it, and index it for search (runs on the server).
      process(id);
    }
    setBusy(false);
    await load();
  }

  async function remove(doc: Doc) {
    if (!confirm(`Delete ${doc.filename}? This cannot be undone.`)) return;
    await supabase().storage.from("club-files").remove([doc.storage_path]);
    const { error } = await supabase().from("documents").delete().eq("id", doc.id);
    if (error) setError(error.message);
    await load();
  }

  const atLimit = club.plan === "free" && docs.length >= FREE_FILE_LIMIT;

  return (
    <div className="space-y-5">
      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!busy && e.dataTransfer.files.length) upload(e.dataTransfer.files);
        }}
        onClick={() => !busy && inputRef.current?.click()}
        animate={{ scale: dragging ? 1.01 : 1 }}
        whileTap={busy ? undefined : { scale: 0.995 }}
        transition={spring}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !busy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`group cursor-pointer rounded-2xl [&>*]:pointer-events-none border-2 border-dashed px-6 py-10 text-center transition-colors duration-200 ${
          dragging
            ? "border-brand-500 bg-brand-50"
            : "border-line-strong bg-surface hover:border-brand-300 hover:bg-brand-50/40"
        }`}
      >
        <motion.span
          animate={{ y: dragging ? -4 : 0, scale: dragging ? 1.08 : 1 }}
          transition={spring}
          className={`mx-auto grid size-12 place-items-center rounded-2xl transition-colors duration-200 ${
            dragging ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700"
          }`}
        >
          {busy ? <Spinner size={20} /> : <Icon.Upload size={22} />}
        </motion.span>
        <p className="mt-4 font-medium">
          {busy ? "Uploading…" : dragging ? "Drop to upload" : "Drag files here, or click to choose"}
        </p>
        <p className="mt-1 text-sm text-subtle">PDF, Word (.docx), Excel (.xlsx), CSV or TXT · max 20 MB</p>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-subtle">
          <Icon.Lock size={12} />
          Don&apos;t upload passwords or sensitive personal data. Scanned PDFs and photos can&apos;t be read yet.
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) upload(e.target.files);
            e.target.value = "";
          }}
        />
      </motion.div>

      {club.plan === "free" && (
        <div className="max-w-sm space-y-1.5">
          <p className={`text-sm ${atLimit ? "text-warning-700" : "text-subtle"}`}>
            {docs.length} of {FREE_FILE_LIMIT} free files used.
            {atLimit && " Upgrade on the Billing tab for unlimited files."}
          </p>
          <ProgressBar value={docs.length / FREE_FILE_LIMIT} tone={atLimit ? "warning" : "brand"} />
        </div>
      )}
      <AnimatePresence>{error && <Notice>{error}</Notice>}</AnimatePresence>

      {docs.length === 0 ? (
        <p className="py-4 text-center text-sm text-subtle">No files yet.</p>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          <AnimatePresence initial={false}>
            {docs.map((d) => (
              <motion.li
                key={d.id}
                layout="position"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: softSpring }}
                exit={{ opacity: 0, transition: quickFade }}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-canvas text-subtle ring-1 ring-line">
                    <Icon.File size={17} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{d.filename}</div>
                    {d.status === "failed" && d.error && <div className="text-sm text-danger-700">{d.error}</div>}
                    {isStuck(d) && !retrying.includes(d.id) && (
                      <div className="text-sm text-warning-700">This is taking too long. Click Retry.</div>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusBadge status={d.status} />
                  {(d.status === "failed" || isStuck(d)) && (
                    <Button
                      onClick={() => retry(d.id)}
                      disabled={retrying.includes(d.id)}
                      className="btn btn-ghost btn-sm text-brand-700"
                    >
                      {retrying.includes(d.id) ? <Spinner size={14} /> : <Icon.Refresh size={14} />}
                      {retrying.includes(d.id) ? "Retrying…" : "Retry"}
                    </Button>
                  )}
                  {isOwner && (
                    <Button
                      onClick={() => remove(d)}
                      className="btn btn-ghost btn-sm hover:bg-danger-50! hover:text-danger-700!"
                      aria-label={`Delete ${d.filename}`}
                    >
                      <Icon.Trash size={14} />
                      <span className="hidden sm:inline">Delete</span>
                    </Button>
                  )}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
