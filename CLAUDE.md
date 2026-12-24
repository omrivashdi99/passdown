@AGENTS.md

# PassDown: rules for Claude Code

PassDown is a course project (Prof. Y. Rosenthal, AI-assisted development). Student club leaders upload
files, the AI asks about missing info, writes a handover guide, and answers questions with sources.
Stack: Next.js 16 (App Router, TypeScript, Tailwind) + Supabase (Auth with Google, Postgres + pgvector,
Storage, Edge Functions) + OpenAI + Stripe (test mode) + Vercel. Read `PARTNER_SETUP.md` for status.

## How to work with us
- We are business students, not programmers. Work **one step at a time**, explain each command in plain
  English before running it, and check it worked before moving on.
- For website steps (Supabase, Google Cloud, OpenAI, Stripe, Vercel, GitHub), say exactly what to click
  and copy, then **wait** until we say we're done.
- Ask before anything that deletes files or data, changes our accounts, or costs money.
- Keep v1 simple. Don't add features beyond `PARTNER_SETUP.md` until v1 works end to end.

## Secrets (never break these)
- **Never** ask for a secret key in chat, never print one, never commit one.
- Browser values go in `.env.local` (copy `.env.example`). Server secrets go in `supabase/.env`
  (copy `supabase/.env.example`) and are loaded with `npx supabase secrets set --env-file supabase/.env`.
- Before every commit, run `git status` and confirm no `.env` file (other than the `.example` files) is listed.

## Supabase
- Hosted project only: ref `nxugyvxqlyayrycquvzw` (name `passdown-2026`). Use `npx supabase ...`.
- **Never** `npx supabase start`, Docker, or `supabase init`.
- Database changes: add a new file in `supabase/migrations/`, then `npx supabase db push --remote`.
  Never edit a migration that was already pushed.
- New tables need explicit `grant` statements (this project does not expose tables by default) and RLS.
- Deploy a function: `npx supabase functions deploy <name> --remote=nxugyvxqlyayrycquvzw --use-api`.
  `stripe-webhook` must be deployed with `--no-verify-jwt`.

## Code
- Write code fresh. Don't copy from the course task app (`pixegami/task-app`, CC BY-NC 4.0): PassDown is commercial.
- Run `npm run dev` in its own terminal. Before committing, run `npm run lint` and `npm run build`.
- Don't run `npm audit fix --force` or upgrade major versions.
- AI answers must only use the club's own files and must cite them. "Ask" says
  "I couldn't find that in your club's files." when nothing matches.

## Documentation
- All documentation is a Quarto book in docs/ (not published; preview with `quarto preview docs`). Follow the project-docs skill.
- Before you change the app, write a spec in docs/specs/ and wait for approval.
- After every change, and before every push, update the docs that the change touches and run `quarto render docs`.
- Never put keys, passwords or tokens in the docs or in any committed file.
