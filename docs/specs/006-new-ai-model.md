# Spec 006: Move to a new AI model

**Status:** live since 2026-12-23. Tested on the live site: gap questions, the guide and Ask all work.

## Goal
OpenAI shuts down `gpt-4o-mini` on January 14, 2027. Without this change, Fill the gaps, the guide and Ask stop working.

## What the user sees
The same features. The wording of answers may differ a little.

## Changes
- Code: `supabase/functions/_shared/utils.ts` uses `gpt-6-luna` with low reasoning, and no longer sends it a `temperature`. An older model still works if `OPENAI_CHAT_MODEL` names one.
- Code: `ask` and `find-gaps` give OpenAI the exact shape of the reply they need.
- Services: deploy `ask`, `find-gaps` and `generate-guide` again. If the `OPENAI_CHAT_MODEL` secret is set, change it or remove it.
- Database: none.

## How to check it
- Find gaps gives 5 to 8 questions.
- The guide has seven sections with sources.
- Ask "How much did we spend on the October event?" Expect $425, from `Budget_2026.xlsx`.
- Ask something that is not in the files. The app says it could not find it.
