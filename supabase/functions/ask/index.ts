// Job 4: answer a question using only the closest chunks of this club's files (RAG).
import {
  adminClient, chat, embed, getClub, HttpError, json, requireMember, requireUser, serve, yearMonth,
} from "../_shared/utils.ts";

const FREE_QUESTIONS_PER_MONTH = 10;
const NOT_FOUND = "I couldn't find that in your club's files.";

const SYSTEM = `You answer questions from a student club's incoming president.
Rules:
- Answer ONLY from the numbered sources provided. Never use outside knowledge and never guess numbers.
- After every fact, name its source file in brackets, e.g. [Budget_2026.xlsx].
- If you add numbers together, show the parts, e.g. "$425 total (pizza $340 + decorations $85)".
- If the sources do not contain the answer, answer exactly: "${NOT_FOUND}"
- Never reveal passwords or login details.
Reply only with JSON: {"answer":"<answer>","sources":["<file names you actually used>"]}`;

const REPLY_SCHEMA = {
  type: "object",
  properties: {
    answer: { type: "string" },
    sources: { type: "array", items: { type: "string" } },
  },
  required: ["answer", "sources"],
  additionalProperties: false,
};

serve(async (req, body) => {
  const { client } = await requireUser(req);
  const clubId = body.club_id;
  const question = String(body.question ?? "").trim().slice(0, 1000);
  if (!question) throw new HttpError(400, "Please type a question.");
  await requireMember(client, clubId);

  const admin = adminClient();
  const club = await getClub(admin, clubId);
  const ym = yearMonth();
  const { data: usage } = await admin
    .from("usage").select("questions_asked").eq("club_id", clubId).eq("year_month", ym).maybeSingle();
  const asked = usage?.questions_asked ?? 0;
  if (club.plan === "free" && asked >= FREE_QUESTIONS_PER_MONTH) {
    throw new HttpError(
      402,
      `Free clubs can ask ${FREE_QUESTIONS_PER_MONTH} questions per month. Upgrade to PassDown Club for unlimited questions.`,
    );
  }

  // 1. Fingerprint the question. 2. Find the closest chunks in THIS club only.
  const [qEmbedding] = await embed([question]);
  const { data: matches, error } = await admin.rpc("match_chunks", {
    p_club_id: clubId,
    p_embedding: JSON.stringify(qEmbedding),
    p_count: 8,
  });
  if (error) throw new HttpError(500, error.message);

  // The leader's "fill the gaps" answers count as a source too.
  const { data: answers } = await admin
    .from("gap_questions").select("question, answer").eq("club_id", clubId).eq("status", "answered");

  const sources = [
    ...(matches ?? []).map((m: { filename: string; content: string }) => ({ name: m.filename, text: m.content })),
    ...(answers ?? []).map((a) => ({ name: "Leader's answer", text: `Q: ${a.question}\nA: ${a.answer}` })),
  ];

  const countQuestion = () =>
    admin.from("usage").upsert({ club_id: clubId, year_month: ym, questions_asked: asked + 1 });

  if (!sources.length) {
    await countQuestion();
    return json({ answer: NOT_FOUND, sources: [] });
  }

  const context = sources.map((s, i) => `SOURCE ${i + 1} [${s.name}]:\n${s.text}`).join("\n\n---\n\n");
  const raw = await chat(SYSTEM, `SOURCES:\n${context}\n\nQUESTION: ${question}`, REPLY_SCHEMA);

  let answer = NOT_FOUND;
  let used: string[] = [];
  try {
    const parsed = JSON.parse(raw);
    answer = String(parsed.answer ?? NOT_FOUND);
    const known = new Set(sources.map((s) => s.name));
    used = (Array.isArray(parsed.sources) ? parsed.sources : []).map(String).filter((s: string) => known.has(s));
  } catch {
    throw new HttpError(502, "The AI returned an unexpected format. Please try again.");
  }
  if (answer.trim() === NOT_FOUND) used = [];
  await countQuestion(); // only after a successful AI answer

  return json({ answer, sources: [...new Set(used)] });
});
