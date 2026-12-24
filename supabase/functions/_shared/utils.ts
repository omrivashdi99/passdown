// Shared helpers for PassDown Edge Functions.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Wraps a handler with CORS, JSON parsing and error handling. */
export function serve(handler: (req: Request, body: any) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    try {
      const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
      return await handler(req, body);
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      const message = err instanceof Error ? err.message : String(err);
      console.error(message);
      return json({ error: message }, status);
    }
  });
}

function env(name: string, fallback?: string): string {
  const value = Deno.env.get(name) ?? fallback;
  if (!value) throw new HttpError(500, `${name} is not set. Add it with: npx supabase secrets set --env-file supabase/.env`);
  return value;
}

/** Service-role client: bypasses RLS. Use only after checking the user's access. */
export function adminClient(): SupabaseClient {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });
}

/** Returns a client acting as the signed-in user (RLS applies) and the user. */
export async function requireUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new HttpError(401, "Not signed in");
  const client = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.getUser(authHeader.replace("Bearer ", ""));
  if (error || !data.user) throw new HttpError(401, "Not signed in");
  return { client, user: data.user };
}

export async function requireMember(client: SupabaseClient, clubId: string, ownerOnly = false) {
  if (!clubId) throw new HttpError(400, "club_id is required");
  const { data, error } = await client.rpc(ownerOnly ? "is_club_owner" : "is_club_member", {
    p_club_id: clubId,
  });
  if (error || !data) {
    throw new HttpError(403, ownerOnly ? "Only the club owner can do this" : "You are not a member of this club");
  }
}

export async function getClub(admin: SupabaseClient, clubId: string) {
  const { data, error } = await admin.from("clubs").select("*").eq("id", clubId).single();
  if (error || !data) throw new HttpError(404, "Club not found");
  return data;
}

export const yearMonth = () => new Date().toISOString().slice(0, 7);

// ---------------------------------------------------------------------------
// OpenAI (plain fetch, key stays on the server)
// ---------------------------------------------------------------------------

const CHAT_MODEL = () => Deno.env.get("OPENAI_CHAT_MODEL") ?? "gpt-6-luna";
const EMBED_MODEL = "text-embedding-3-small"; // 1536 dimensions, matches vector(1536)

async function openai(path: string, payload: unknown) {
  const res = await fetch(`https://api.openai.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("OPENAI_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new HttpError(502, `OpenAI error: ${data?.error?.message ?? res.status}`);
  return data;
}

export async function embed(texts: string[]): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 100) {
    const data = await openai("embeddings", { model: EMBED_MODEL, input: texts.slice(i, i + 100) });
    for (const item of data.data) out.push(item.embedding);
  }
  return out;
}

/** Ask the AI. Pass a JSON schema to get a reply in exactly that shape. */
export async function chat(system: string, user: string, schema?: Record<string, unknown>): Promise<string> {
  const model = CHAT_MODEL();
  // GPT-6 models reason before they answer and don't take `temperature`; older models do.
  const gpt6 = model.startsWith("gpt-6");
  const data = await openai("chat/completions", {
    model,
    ...(gpt6 ? { reasoning_effort: "low" } : { temperature: 0.2 }),
    ...(schema
      ? { response_format: { type: "json_schema", json_schema: { name: "reply", strict: true, schema } } }
      : {}),
    messages: [
      { role: gpt6 ? "developer" : "system", content: system },
      { role: "user", content: user },
    ],
  });
  return data.choices?.[0]?.message?.content ?? "";
}

/**
 * The club's material as plain text, labelled with its source, capped at maxChars.
 * Includes every answered "fill the gaps" question as one more source.
 */
export async function clubMaterial(admin: SupabaseClient, clubId: string, maxChars = 40000) {
  const [{ data: chunks }, { data: answers }] = await Promise.all([
    admin
      .from("document_chunks")
      .select("content, document_id, documents(filename)")
      .eq("club_id", clubId)
      .order("id"),
    admin
      .from("gap_questions")
      .select("question, answer")
      .eq("club_id", clubId)
      .eq("status", "answered"),
  ]);

  const parts: string[] = [];
  let total = 0;
  for (const a of answers ?? []) {
    const p = `[Source: Leader's answer]\nQ: ${a.question}\nA: ${a.answer}`;
    parts.push(p);
    total += p.length;
  }
  for (const c of chunks ?? []) {
    // deno-lint-ignore no-explicit-any
    const filename = (c as any).documents?.filename ?? "unknown file";
    const p = `[Source: ${filename}]\n${c.content}`;
    if (total + p.length > maxChars) break;
    parts.push(p);
    total += p.length;
  }
  return { text: parts.join("\n\n---\n\n"), chunkCount: chunks?.length ?? 0, answerCount: answers?.length ?? 0 };
}
