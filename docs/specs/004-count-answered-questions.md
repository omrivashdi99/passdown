# Spec 004: Count a question only after an answer

**Status:** done on 2026-12-20 (commit `59bb06f`)

*This spec was written after the change, from the commit and the code.*

## Goal
Be fair to free clubs. A question used one of the 10 monthly questions even when the AI failed.

## What the user sees
A failed question no longer reduces the number of questions left.

## Changes
- Code: `supabase/functions/ask/index.ts` adds to the count after the AI answers. "I couldn't find that" is an answer, so it counts.
- Database, services and keys: none.

## How to check it
- Ask a question: the number left goes down by one.
- Make the AI call fail, for example with a wrong key in a test project: the number stays the same.
