# PassDown: partner setup and status

Read this first, then open Claude Code in this folder. Claude reads `CLAUDE.md` automatically.

## Status (2026-12-20)

| Step | Status |
|---|---|
| A–B. Tools, repo, Next.js app | ✅ Done |
| C. Supabase project `passdown-2026` (ref `nxugyvxqlyayrycquvzw`), auth URLs, Confirm email off | ✅ Done |
| D. Google sign-in (Google Cloud project `passdown`, client `PassDown web`) | ✅ Done |
| G. Database: 9 tables, security rules (RLS), private `club-files` storage, AI search (pgvector) | ✅ Done and tested |
| H. 6 Edge Functions written and deployed | ✅ Done. **They need keys to work** (see below) |
| Screens: login, My clubs, Files, Fill the gaps, Guide, Ask, Members, Billing, invite link | ✅ Built |
| Sample files in `sample-files/` (made-up data) | ✅ Done |
| **E. OpenAI key** | ⬜ **To do** |
| **F. Stripe sandbox, product, webhook** | ⬜ **To do** |
| **I. Full test** | ⬜ **To do** |
| K. Vercel deploy: live at https://passdown-xi.vercel.app | ✅ Done |
| Course extension | ⬜ **To do** (partners) |

Until the keys are added, the app shows clear messages such as "OPENAI_API_KEY is not set".

---

## 1. Get access (the project owner does this once)

- **GitHub:** repo **Settings → Collaborators → Add people**.
- **Supabase:** organization **omrivashdi → Team → Invite** (if the free plan allows it).
- **Google Cloud:** project `passdown` → **IAM → Grant access**, and **Google Auth Platform → Audience → Test users → Add users**
  for every Google account that will sign in.

## 2. Set up your computer

1. Clone the repo, open the folder, run `npm install`.
2. Copy `.env.example` to `.env.local` (values are already filled in; they are not secret).
3. `npx supabase login`, then `npx supabase link --project-ref nxugyvxqlyayrycquvzw`.
4. Run `npm run dev` in its own terminal and open http://localhost:3000.

## 3. Add the keys

Copy `supabase/.env.example` to `supabase/.env` and paste each value after its `=`. **Never commit it or paste it in chat.**

### E. OpenAI (platform.openai.com)
1. **Settings → Projects → Create project** `passdown`.
2. In that project, open **Limits** and set a hard monthly limit (e.g. $5).
3. **API keys → Create new secret key** (project `passdown`), then paste it after `OPENAI_API_KEY=`.

### F. Stripe (dashboard.stripe.com, sandbox / test mode only)
1. **Sandboxes → Create sandbox** `PassDown`, then switch into it.
2. **Product catalog → Add product** `PassDown Club`: **Recurring, $29, Yearly**. Copy the **Price ID** (`price_...`) after `STRIPE_PRICE_ID=`.
3. **Settings → Billing → Customer portal → Activate** (defaults are fine).
4. **Developers → API keys**: copy the **Secret key** (`sk_test_...`) after `STRIPE_SECRET_KEY=`.
5. **Developers → Webhooks → Add destination**:
   - URL: `https://nxugyvxqlyayrycquvzw.supabase.co/functions/v1/stripe-webhook`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the **Signing secret** (`whsec_...`) after `STRIPE_WEBHOOK_SECRET=`.

### Load the keys into Supabase
```
npx supabase secrets set --env-file supabase/.env --project-ref nxugyvxqlyayrycquvzw
```
No redeploy needed: the functions read the secrets on the next call.

## 4. Test it (step I)

1. Sign in with Google → create a club.
2. **Files:** upload the 3 files in `sample-files/`. All should turn **Ready**.
3. **Fill the gaps:** click the button, answer one question (e.g. the faculty advisor), skip one.
4. **Handover guide:** generate it. Check all 7 sections.
5. **Ask:** "How much did we spend on the October event?" → expect **$425 (pizza $340 + decorations $85)** citing `Budget_2026.xlsx`.
   Then ask something not in the files (e.g. "What is our Instagram password?") → expect "I couldn't find that…".
6. **Free limit:** try a 4th file on the free club → it must be blocked.
7. **Billing:** Upgrade → test card `4242 4242 4242 4242`, any future date, any CVC → the club shows **PassDown Club**. Then **Manage subscription** opens the portal.
8. **Members:** invite a second Google account (must be a Google test user), copy the invite link, open it signed in as that account → it sees only that club.

## 5. Vercel (step K): ✅ done

Live site: **https://passdown-xi.vercel.app**. Vercel project `passdown` (owner's account) redeploys automatically
on every push to `main`. It holds the 2 variables from `.env.example` (type **Config**; they are not secret).
That URL is already allowed in Supabase (Redirect URLs) and Google Cloud (Authorized JavaScript origins).
The secret keys (OpenAI, Stripe) never go to Vercel; they live only in Supabase secrets.

## How it fits together

| Piece | Where |
|---|---|
| Database schema, RLS, storage, search | `supabase/migrations/` |
| Read files → chunks → embeddings | `supabase/functions/process-document` |
| Gap questions / guide / Ask (RAG) | `supabase/functions/find-gaps`, `generate-guide`, `ask` |
| Stripe Checkout + portal / webhook | `supabase/functions/create-stripe-session`, `stripe-webhook` |
| Screens | `src/app/` and `src/components/club/` |

Free plan limits: 3 files (enforced by the database) and 10 Ask questions a month (enforced in `ask`).
Free clubs get one guide; PassDown Club can regenerate anytime.

## Reminders
- Supabase free projects pause after about a week idle: open the dashboard and **restore** before demos.
- Check `git status` before every push: no `.env.local` or `supabase/.env`.
