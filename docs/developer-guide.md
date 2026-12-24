# Developer guide

## Architecture

```text
BROWSER: the pages (Next.js, served by Vercel)
   |  1. sign-in, clubs, members, files, answers
   v
SUPABASE: Auth, database, storage, Edge Functions
   |  2. functions call OpenAI (AI) and Stripe (checkout)
   v
OPENAI, STRIPE, GOOGLE (sign-in)
   |  3. Stripe calls the stripe-webhook function
   v
SUPABASE: the club's plan changes
```

- **Vercel** serves the pages. It holds no secret keys.
- **Supabase** holds the logins, the database, the private files and six Edge Functions (small programs that run on its servers).
- **Google** confirms who a person is.
- **OpenAI** turns text into numbers for search, finds gaps, writes guides and answers questions.
- **Stripe** takes test payments and reports subscription changes.

The browser is not trusted. Access rules live in the database, and anything that needs a secret key runs in an Edge Function.

### Trace: ask a question

1. `AskTab.tsx` sends the question and club ID to the `ask` function, with the person's login token.
2. `ask` checks the login, that the person is a member, and the monthly limit.
3. OpenAI turns the question into 1,536 numbers (an embedding).
4. The database function `match_chunks` returns the 8 closest passages from this club.
5. `ask` sends the question, those passages and the leader's answers to OpenAI.
6. It adds 1 to `usage` and returns the answer with its sources.

### Trace: pay

1. `BillingTab.tsx` calls `create-stripe-session`, which checks that the person is an owner.
2. The function creates a Stripe checkout page. The price ID comes from a server secret, so the browser can't change it.
3. The person pays on Stripe's page.
4. Stripe sends a signed message to `stripe-webhook`. The function checks the signature and its age (at most 5 minutes).
5. The function sets the club's plan. The page checks every 2 seconds until it changes.

### Trace: upload a file

1. `FilesTab.tsx` adds a `documents` row. A trigger refuses a 4th file on a free club, and a rule checks the storage path.
2. The browser uploads the file to the private `club-files` bucket.
3. `process-document` checks access, reads the text, splits it into passages of about 1,200 characters (or 15 spreadsheet rows), and gets their embeddings.
4. It saves them in `document_chunks` and marks the file Ready, or Failed with a reason.

### Trace: sign in

1. The home page asks Supabase for a Google sign-in.
2. Google sends the browser back to Supabase, which returns it to `/auth/callback`.
3. On a first sign-in, a trigger creates the person's `profiles` row.
4. The callback page opens My clubs, or the invite link that the person started from.

## Code map

| Path | What it holds |
|---|---|
| `src/app/page.tsx` | Home page and sign-in button |
| `src/app/auth/callback/` | Finishes the Google sign-in |
| `src/app/clubs/` | My clubs, and the page of one club |
| `src/app/invite/[token]/` | The page an invite link opens |
| `src/components/club/` | One file for each tab: Files, Gaps, Guide, Ask, Members, Billing |
| `src/components/ui.tsx`, `motion.tsx` | Shared icons, buttons and animations |
| `src/lib/supabase.ts` | The connection to Supabase, and calls to functions |
| `supabase/migrations/` | The database, as numbered changes |
| `supabase/functions/_shared/utils.ts` | Login checks and OpenAI calls shared by the functions |
| `supabase/functions/_shared/chunk.ts` | Splits long text into passages |
| `supabase/functions/process-document/` | Reads a file and prepares it for search |
| `supabase/functions/find-gaps/` | Asks about missing information |
| `supabase/functions/generate-guide/` | Writes the guide |
| `supabase/functions/ask/` | Answers a question |
| `supabase/functions/create-stripe-session/` | Opens Stripe's checkout or subscription page |
| `supabase/functions/stripe-webhook/` | Receives Stripe's messages |
| `supabase/seed.sql` | Optional sample data |
| `sample-files/` | Made-up files for testing |

## Database

Row Level Security (RLS) is on for all nine tables. Logged-out visitors have no access to them. "Member" and "owner" below mean of that row's club.

| Table | One row is | Main columns | Who can do what |
|---|---|---|---|
| `profiles` | A person | `id`, `email`, `name`, `created_at` | People see themselves and people in their clubs. They can change only their own name |
| `clubs` | A club | `id`, `name`, `school`, `created_by`, `plan`, `stripe_customer_id`, `stripe_subscription_id`, `plan_renews_at`, `created_at` | Members and the creator read. Any signed-in person creates. Owners change only the name and school |
| `club_members` | A person in a club | `club_id`, `user_id`, `role`, `created_at` | Members read. Owners remove others, but not themselves |
| `club_invites` | An invite | `id`, `club_id`, `email`, `token`, `role`, `invited_by`, `accepted_at`, `created_at` | Owners create, read and cancel |
| `documents` | An uploaded file | `id`, `club_id`, `storage_path`, `filename`, `mime_type`, `status`, `error`, `uploaded_by`, `created_at` | Members read and add. Owners delete |
| `document_chunks` | A passage of a file | `id`, `document_id`, `club_id`, `content`, `embedding` | Members read. Only functions write |
| `gap_questions` | A question about missing information | `id`, `club_id`, `topic`, `question`, `answer`, `status`, `created_at` | Members read, and change the answer and status. Only functions create or delete |
| `guides` | A generated guide | `id`, `club_id`, `content_md`, `created_at` | Members read. Only functions write |
| `usage` | A club's use in one month | `club_id`, `year_month`, `files_uploaded`, `questions_asked` | Members read. Only functions write |

**Storage.** `club-files` is private, with a limit of 20 MB per file. Paths look like `{club_id}/{document_id}-{filename}`. Members can read, add and delete files in their club's folder.

**Database functions**

- `is_club_member`, `is_club_owner`, `can_access_club_path`: used by the rules.
- `accept_invite`: checks that the email matches, then adds the person, or makes an existing member an owner.
- `invite_club_if_member`: finds the club when an invite was already used.
- `match_chunks`: finds the passages closest in meaning to a question.

**Triggers:** create a profile for a new person, make a club's creator its owner, and enforce the 3-file limit.

## Decisions

The team must confirm the reason for each one. Reasons marked "(confirm)" were suggested from the code.

| Date | Decision | Why | Rejected |
|---|---|---|---|
| 2026-12-20 | Next.js, Supabase and Vercel | The course requires this architecture | Not applicable |
| 2026-12-20 | The plan belongs to the club, not to a person | Leaders change, and the club stays (confirm) | A subscription for each person |
| 2026-12-20 | Answer from the closest passages of the club's files (called RAG) | Answers can name a source, and less text is sent to OpenAI (confirm) | Sending every file with every question |
| 2026-12-20 | Keep the search data in Supabase, with pgvector | One database, protected by the same rules (confirm) | A separate search service |
| 2026-12-20 | Copy an invite link instead of sending email | One service fewer in the first version (confirm) | An email service |
| 2026-12-20 | Google sign-in only | No passwords for PassDown to handle (confirm) | Email and password |
| 2026-12-20 | Make the PDF with the browser's print window | No extra package (confirm) | Creating the PDF on a server |
| 2026-12-23 | Use `gpt-6-luna` for gaps, guides and answers | OpenAI shuts down `gpt-4o-mini` on January 14, 2027, and recommends this model | Staying on `gpt-4o-mini` |

## Known problems

- The guide uses only about the first 40,000 characters of material.
- Find gaps has no monthly limit.
- Any member can delete a stored file by calling storage directly.

When you fix one, write a spec, remove it from this list, and update the [PRD](prd.md) and [user guide](user-guide.md).

## How to test

There are no automated tests yet. Before every push, run:

```bash
npm run lint
npm run build
```

Then follow [Check it](installation-guide.md#check-it) with two Google accounts. The second account must not be able to open the first one's club.

## How to change the app

1. Write a spec in `docs/specs/` with the next number, and add it to `docs/_quarto.yml`.
2. Create a branch: `git switch -c short-name`.
3. Make the change. For the database, add a **new** migration. Never edit one that was already applied.
4. Test it, and update these documents.
5. Open a pull request. A teammate reviews it before it is merged.
6. Vercel puts `main` online. Database and function changes are sent separately, with `db push` and `functions deploy`.
