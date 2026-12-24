// Job 2: compare the club's material to the guide checklist and ask 5-8 questions.
import { adminClient, chat, clubMaterial, HttpError, json, requireMember, requireUser, serve } from "../_shared/utils.ts";

const CHECKLIST = [
  "overview: mission, size, meeting schedule",
  "advisor: faculty advisor name and role",
  "contacts: school offices, partner clubs",
  "vendors: food, venues, printing, suppliers used for events",
  "budget: funding sources, spending per event, approval process",
  "calendar: recurring events and deadlines",
  "accounts: which accounts and tools the club uses (names only, never passwords)",
  "lessons: what worked and what did not, per event",
];

const SYSTEM = `You help student club leaders write a handover guide for the next president.
You receive the club's material and a checklist. Find checklist items that are missing or unclear in the material.
Write 5 to 8 short, specific questions the outgoing leader can answer in one or two sentences.
Never ask for passwords, login details or sensitive personal data.
Reply only with JSON: {"questions":[{"topic":"<checklist topic word>","question":"<question>"}]}`;

const REPLY_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: { topic: { type: "string" }, question: { type: "string" } },
        required: ["topic", "question"],
        additionalProperties: false,
      },
    },
  },
  required: ["questions"],
  additionalProperties: false,
};

serve(async (req, body) => {
  const { client } = await requireUser(req);
  const clubId = body.club_id;
  await requireMember(client, clubId);

  const admin = adminClient();
  const material = await clubMaterial(admin, clubId, 30000);
  if (!material.chunkCount && !material.answerCount) {
    throw new HttpError(400, "Upload at least one file (and wait until it is Ready) before finding gaps.");
  }

  const { data: existing } = await admin.from("gap_questions").select("question").eq("club_id", clubId);
  const alreadyAsked = (existing ?? []).map((q) => `- ${q.question}`).join("\n") || "(none)";

  const raw = await chat(
    SYSTEM,
    `CHECKLIST:\n${CHECKLIST.map((c) => `- ${c}`).join("\n")}\n\nQUESTIONS ALREADY ASKED (do not repeat):\n${alreadyAsked}\n\nCLUB MATERIAL:\n${material.text}`,
    REPLY_SCHEMA,
  );

  let questions: { topic: string; question: string }[] = [];
  try {
    questions = JSON.parse(raw).questions ?? [];
  } catch {
    throw new HttpError(502, "The AI returned an unexpected format. Please try again.");
  }
  questions = questions
    .filter((q) => q?.question?.trim())
    .slice(0, 8)
    .map((q) => ({ topic: String(q.topic ?? "other").slice(0, 40), question: String(q.question).slice(0, 500) }));

  // Replace unanswered questions; keep answered and skipped ones.
  await admin.from("gap_questions").delete().eq("club_id", clubId).eq("status", "open");
  if (questions.length) {
    const { error } = await admin.from("gap_questions").insert(questions.map((q) => ({ club_id: clubId, ...q })));
    if (error) throw new HttpError(500, error.message);
  }
  return json({ count: questions.length });
});
