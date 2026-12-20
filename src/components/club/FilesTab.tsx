"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { callFunction, supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";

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

const STATUS_STYLE: Record<Doc["status"], string> = {
  processing: "bg-amber-100 text-amber-800",
  ready: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
};

export default function FilesTab({ club, isOwner }: ClubContext) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data } = await supabase()
      .from("documents")
      .select("id, filename, status, error, storage_path, created_at")
      .eq("club_id", club.id)
      .order("created_at");
    setDocs((data as Doc[]) ?? []);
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
    <div className="space-y-4">
      <div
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
        className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center ${
          dragging ? "border-indigo-500 bg-indigo-50" : "border-zinc-300 bg-white hover:border-indigo-400"
        }`}
      >
        <p className="font-medium">{busy ? "Uploading…" : "Drag files here, or click to choose"}</p>
        <p className="mt-1 text-sm text-zinc-500">PDF, Word (.docx), Excel (.xlsx), CSV or TXT · max 20 MB</p>
        <p className="mt-1 text-xs text-zinc-400">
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
      </div>

      {club.plan === "free" && (
        <p className={`text-sm ${atLimit ? "text-amber-700" : "text-zinc-500"}`}>
          {docs.length} of {FREE_FILE_LIMIT} free files used.
          {atLimit && " Upgrade on the Billing tab for unlimited files."}
        </p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {docs.length === 0 ? (
        <p className="text-zinc-500">No files yet.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate font-medium">{d.filename}</div>
                {d.status === "failed" && d.error && <div className="text-sm text-red-600">{d.error}</div>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[d.status]}`}>
                  {d.status === "processing" ? "Processing" : d.status === "ready" ? "Ready" : "Failed"}
                </span>
                {d.status === "failed" && (
                  <button onClick={() => process(d.id)} className="text-sm text-indigo-700 hover:underline">
                    Retry
                  </button>
                )}
                {isOwner && (
                  <button onClick={() => remove(d)} className="text-sm text-zinc-500 hover:text-red-600">
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
