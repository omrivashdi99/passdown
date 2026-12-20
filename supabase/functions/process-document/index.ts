// Job 1: read an uploaded file -> text -> chunks -> embeddings -> document_chunks.
import { Buffer } from "node:buffer";
import { extractText, getDocumentProxy } from "npm:unpdf@1";
import mammoth from "npm:mammoth@1";
import * as XLSX from "npm:xlsx@0.18.5";
import { adminClient, embed, HttpError, json, requireUser, serve, yearMonth } from "../_shared/utils.ts";

const CHUNK_CHARS = 1200;
const ROWS_PER_CHUNK = 15;

/** Split prose into ~CHUNK_CHARS pieces on paragraph and sentence boundaries. */
function chunkText(text: string): string[] {
  const paragraphs = text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const para of paragraphs) {
    const pieces = para.length > CHUNK_CHARS ? para.match(/[^.!?]+[.!?]*\s*/g) ?? [para] : [para];
    for (const piece of pieces) {
      if (current && current.length + piece.length > CHUNK_CHARS) {
        chunks.push(current.trim());
        current = "";
      }
      current += (current ? "\n\n" : "") + piece;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/** Spreadsheets: a few rows per chunk, each chunk repeats the sheet name and header row. */
function chunkWorkbook(buf: ArrayBuffer): string[] {
  const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
  const chunks: string[] = [];
  for (const sheetName of wb.SheetNames) {
    const rows: string[] = XLSX.utils
      .sheet_to_csv(wb.Sheets[sheetName], { blankrows: false })
      .split("\n")
      .filter((r: string) => r.replace(/,/g, "").trim());
    if (!rows.length) continue;
    const [header, ...body] = rows;
    if (!body.length) {
      chunks.push(`Sheet: ${sheetName}\n${header}`);
      continue;
    }
    for (let i = 0; i < body.length; i += ROWS_PER_CHUNK) {
      chunks.push(`Sheet: ${sheetName}\n${header}\n${body.slice(i, i + ROWS_PER_CHUNK).join("\n")}`);
    }
  }
  return chunks;
}

async function extractChunks(buf: ArrayBuffer, filename: string): Promise<string[]> {
  const ext = filename.toLowerCase().split(".").pop();
  switch (ext) {
    case "pdf": {
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      const { text } = await extractText(pdf, { mergePages: false });
      const joined = (Array.isArray(text) ? text : [text]).join("\n\n");
      if (!joined.trim()) {
        throw new Error("No text found. Scanned PDFs and images are not supported yet.");
      }
      return chunkText(joined);
    }
    case "docx": {
      // mammoth's Node build (used by Deno's npm support) accepts `buffer`, not `arrayBuffer`.
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
      return chunkText(value);
    }
    case "xlsx":
    case "xls":
    case "csv":
      return chunkWorkbook(buf);
    case "txt":
    case "md":
      return chunkText(new TextDecoder().decode(buf));
    default:
      throw new Error(`Unsupported file type: .${ext}. Use PDF, DOCX, XLSX, CSV or TXT.`);
  }
}

serve(async (req, body) => {
  const { client } = await requireUser(req);
  const documentId = body.document_id;
  if (!documentId) throw new HttpError(400, "document_id is required");

  // RLS: the user can only read documents of clubs they belong to.
  const { data: doc } = await client.from("documents").select("*").eq("id", documentId).single();
  if (!doc) throw new HttpError(404, "Document not found");

  const admin = adminClient();
  try {
    const { data: file, error } = await admin.storage.from("club-files").download(doc.storage_path);
    if (error || !file) throw new Error("Could not download the file from storage");

    const chunks = (await extractChunks(await file.arrayBuffer(), doc.filename)).filter((c) => c.length > 0);
    if (!chunks.length) throw new Error("The file has no readable text");

    const embeddings = await embed(chunks);

    await admin.from("document_chunks").delete().eq("document_id", doc.id);
    const { error: insertError } = await admin.from("document_chunks").insert(
      chunks.map((content, i) => ({
        document_id: doc.id,
        club_id: doc.club_id,
        content,
        embedding: JSON.stringify(embeddings[i]),
      })),
    );
    if (insertError) throw new Error(insertError.message);

    await admin.from("documents").update({ status: "ready", error: null }).eq("id", doc.id);

    const ym = yearMonth();
    const { data: usage } = await admin
      .from("usage").select("files_uploaded").eq("club_id", doc.club_id).eq("year_month", ym).maybeSingle();
    await admin.from("usage").upsert({
      club_id: doc.club_id,
      year_month: ym,
      files_uploaded: (usage?.files_uploaded ?? 0) + 1,
    });

    return json({ status: "ready", chunks: chunks.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await admin.from("documents").update({ status: "failed", error: message }).eq("id", doc.id);
    return json({ status: "failed", error: message }, 200);
  }
});
