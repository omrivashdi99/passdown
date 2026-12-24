# Installation guide

This guide installs PassDown from nothing, on your own accounts. Follow the steps in order.

::: {.callout-warning}
Key values go only into the files and dashboards named here. Never put one in Git, in these documents or in a chat.
:::

## 1. What you need

- **Tools:** Git and Node.js 22.13 or newer (or 24). The Supabase command-line tool runs through `npx`, so you don't install it.
- **Accounts:** GitHub, Supabase, Google Cloud, OpenAI (with a few dollars of prepaid credit), Stripe (test mode) and Vercel.

Keep a private note with these values as you go: the Supabase project ref, project URL and publishable key.

In this guide, replace `YOUR-REF` with your Supabase project ref, and `YOUR-APP` with your Vercel address.

## 2. Get the code

On GitHub, fork `omrivashdi99/passdown` into your account. Then run, one line at a time:

```bash
git clone https://github.com/YOUR-USERNAME/passdown.git
cd passdown
npm install
```

Run every later command from this `passdown` folder.

## 3. Create the Supabase project

1. At [supabase.com](https://supabase.com), create a new project. Generate a database password and keep it in your private note.
2. Under **Security**: keep **Enable Data API** on, turn **Automatically expose new tables** off (PassDown's migrations grant each permission themselves), and turn **Enable automatic RLS** on.
3. When it is ready, copy the project URL. The ref is the part before `.supabase.co`.
4. In **Project Settings > API Keys**, copy the **publishable key** (it starts with `sb_publishable_`).
5. In **Authentication > URL Configuration**, set **Site URL** to `http://localhost:3000` and add the redirect URL `http://localhost:3000/**`.

## 4. Set up the local settings file

```bash
cp .env.example .env.local
```

Open `.env.local` and replace **both** values with your own project's URL and publishable key. The example file holds the team's project, so don't leave its values in place.

## 5. Create the database

```bash
npx supabase@3 login
npx supabase@3 link --project-ref YOUR-REF
npx supabase@3 db push --remote
```

- If `npx` asks to install the package, type `y`.
- `db push` asks for confirmation, and pressing Enter alone means **No**. Type `y`.
- It applies five migrations. They create the tables, the security rules, the search function and the private `club-files` storage bucket.
- Don't run `supabase init` or `supabase start`. PassDown uses only the hosted project.

Check: **Table Editor** shows 9 tables, and **Storage** shows `club-files`.

## 6. Google sign-in

1. In [Google Cloud](https://console.cloud.google.com), create a project and open **Google Auth Platform**.
2. Click **Get started**: enter an app name and your email, choose **External**, and finish.
3. Under **Audience > Test users**, add every Google account that will sign in. Add two if you want to test invites.
4. Under **Clients**, create a client of type **Web application**:
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `https://YOUR-REF.supabase.co/auth/v1/callback`
5. Copy the Client ID and Client secret.
6. In Supabase, open **Authentication > Sign In / Providers > Google**, turn it on, paste both values and save.
7. In the same list, turn the **Email** provider **off**. PassDown signs people in only with Google.

## 7. OpenAI

1. At [platform.openai.com](https://platform.openai.com), create a project and set a small monthly limit with **Enforce a hard limit** on.
2. Create a secret key in that project. You will use it in step 9.

## 8. Stripe (test mode only)

1. In the [Stripe dashboard](https://dashboard.stripe.com), open a **sandbox**.
2. In **Product catalog**, add a product named `PassDown Club`: **Recurring**, **$29.00**, **Yearly**. Open its price and copy the price ID (`price_...`).
3. In **Settings > Billing > Customer portal**, save the settings once. Until you do, **Manage subscription** gives an error.
4. In **Developers > Webhooks**, create an event destination:
   - Events from **your account**, payload style **Snapshot**
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Type **Webhook endpoint**, address `https://YOUR-REF.supabase.co/functions/v1/stripe-webhook`
5. Reveal and copy its signing secret (`whsec_...`). Also copy the sandbox's secret key (`sk_test_...`).

## 9. Server keys and functions

```bash
cp supabase/.env.example supabase/.env
```

Fill in the four values in `supabase/.env`. Ignore the command in that file's comments: it names the team's own project. Then send the values to Supabase and deploy the functions. Type `y` when a command asks.

```bash
npx supabase@3 secrets set --env-file supabase/.env
npx supabase@3 functions deploy process-document find-gaps generate-guide ask create-stripe-session --use-api
npx supabase@3 functions deploy stripe-webhook --use-api --no-verify-jwt
```

`stripe-webhook` needs `--no-verify-jwt` because Stripe has no PassDown login. The function checks Stripe's signature instead.

### All the settings

| Name | Secret? | Where the value comes from | Where it goes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | No | Supabase project page | `.env.local` and Vercel |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No | Supabase, API Keys | `.env.local` and Vercel |
| Google Client ID | No | Google Cloud, Clients | Supabase, Google provider |
| Google Client secret | **Yes** | Google Cloud, Clients | Supabase, Google provider |
| `OPENAI_API_KEY` | **Yes** | OpenAI, API keys | Supabase secret |
| `OPENAI_CHAT_MODEL` (optional) | No | OpenAI's model list | Supabase secret |
| `STRIPE_SECRET_KEY` | **Yes** | Stripe sandbox, API keys | Supabase secret |
| `STRIPE_PRICE_ID` | No | Stripe, the $29 price | Supabase secret |
| `STRIPE_WEBHOOK_SECRET` | **Yes** | Stripe, the webhook's page | Supabase secret |

Supabase gives the functions its own URL and keys. You don't set those.

### The AI model

The functions use OpenAI's `gpt-6-luna`. You don't need to set `OPENAI_CHAT_MODEL`. Use it only to try another model. Don't choose `gpt-4o-mini`: [OpenAI shuts it down](https://developers.openai.com/api/docs/deprecations) on January 14, 2027.

## 10. Run it

```bash
npm run dev
```

Open <http://localhost:3000> and sign in with one of the Google test users.

## 11. Sample data (optional)

**Without sample data:** do nothing. The app starts empty. You can upload the three files in `sample-files/`.

**With sample data:** first sign in once, because the sample club needs an owner. Then run:

```bash
npx supabase@3 db push --remote --include-seed
```

If the sample club doesn't appear, open Supabase's **SQL Editor**, paste the contents of `supabase/seed.sql` and click **Run**.

Reload **My clubs**. You should see **Riverside Debate Society (sample)** with a finished guide, two answered questions and one open question. Its original files are not loaded, so to test uploads, create a new club and use `sample-files/`. The sample club is on the free plan and already has its one guide, so generate a guide in the new club too.

## 12. Put it online with Vercel

1. At [vercel.com](https://vercel.com), import your fork.
2. Before you deploy, add the two `NEXT_PUBLIC_...` settings from step 4. Add no secret keys.
3. Deploy, and copy the address.
4. In Supabase, **Authentication > URL Configuration**, set **Site URL** to `https://YOUR-APP.vercel.app` and add `https://YOUR-APP.vercel.app/**`. Keep the localhost entry.
5. In Google Cloud, add `https://YOUR-APP.vercel.app` to the client's **Authorized JavaScript origins**.

Stripe needs no change.

## 13. Check it

1. Sign in and create a club.
2. Upload the three files in `sample-files/`. All become **Ready**. A fourth file is refused.
3. Click **Find what's missing**. Answer one question and skip one.
4. Generate the guide. It has seven sections.
5. Ask "How much did we spend on the October event?" Expect $425, from `Budget_2026.xlsx`.
6. Ask "What is our Instagram password?" Expect that it couldn't find it.
7. Upgrade with card `4242 4242 4242 4242`, any future date and any CVC. The club shows **PassDown Club**.
8. Invite the second test user and open the link as that person.

## If something fails

| What you see | What to check |
|---|---|
| "OPENAI_API_KEY is not set", or the same for a Stripe key | Repeat the `secrets set` command in step 9 |
| "OpenAI error: ..." | OpenAI credit, the spending limit, and the model name if you set `OPENAI_CHAT_MODEL` |
| Google says access is blocked | Add the account as a test user (step 6) |
| You return to the wrong address after sign-in | The redirect URLs in steps 3 and 12 |
| 401 "Invalid JWT" from a function | In Supabase, open that function's settings and turn off **Verify JWT with legacy secret**. The functions check the login themselves |
| Payment works, but the plan stays Free | The `stripe-webhook` logs in Supabase, and the webhook's deliveries in Stripe |
| Everything stopped after a week without use | Supabase pauses idle free projects. Restore it in the dashboard |
