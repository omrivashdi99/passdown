// Job 3: write the 7-section handover guide from the club's files and answers.
import {
  adminClient, chat, clubMaterial, getClub, HttpError, json, requireMember, requireUser, serve,
} from "../_shared/utils.ts";

const SYSTEM = `You write handover guides for student clubs, for the incoming president.
Use ONLY the information in the club material. Never guess or invent names, numbers, dates or contact details.
If a section has no information, write exactly: "Not documented. Ask the advisor."
After each fact, name its source in brackets, e.g. [Budget_2026.xlsx] or [Leader's answer].
Never include passwords or login details, even if they appear in the material; list account names only.
Write in clear, friendly markdown with exactly these sections:

# Handover Guide: <club name>
## 1. Club overview
(mission, size, meeting schedule)
## 2. Key contacts
(advisor, school offices, vendors, partner clubs; names and roles; contact details only if they appear in the material)
## 3. Budget
(where the money comes from, what was spent per event, approval process)
## 4. Yearly calendar
(recurring events and deadlines)
## 5. What worked / what didn't
(lessons per event)
## 6. Accounts and tools
(names only, never passwords)
## 7. Open items for the new president`;

serve(async (req, body) => {
  const { client } = await requireUser(req);
  const clubId = body.club_id;
  await requireMember(client, clubId);

  const admin = adminClient();
  const club = await getClub(admin, clubId);

  if (club.plan === "free") {
    const { count } = await admin.from("guides").select("id", { count: "exact", head: true }).eq("club_id", clubId);
    if ((count ?? 0) > 0) {
      throw new HttpError(402, "Free clubs get one guide. Upgrade to PassDown Club to regenerate anytime.");
    }
  }

  const material = await clubMaterial(admin, clubId, 40000);
  if (!material.chunkCount && !material.answerCount) {
    throw new HttpError(400, "Upload at least one file (and wait until it is Ready) before generating the guide.");
  }

  const content = await chat(
    SYSTEM,
    `CLUB NAME: ${club.name}${club.school ? ` (${club.school})` : ""}\n\nCLUB MATERIAL:\n${material.text}`,
  );
  if (!content.trim()) throw new HttpError(502, "The AI returned an empty guide. Please try again.");

  const { data, error } = await admin.from("guides").insert({ club_id: clubId, content_md: content }).select().single();
  if (error) throw new HttpError(500, error.message);
  return json({ guide: data });
});
