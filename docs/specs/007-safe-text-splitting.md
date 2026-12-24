# Spec 007: Keep amounts whole when splitting text

**Status:** live since 2026-12-23. Tested with sample text only, not yet with a long file on the live site.

## Goal
Long paragraphs were cut at every period, so $340.50 or an email address could be broken in two.

## What the user sees
More reliable amounts and addresses in answers and guides.

## Changes
- Code: a new file, `supabase/functions/_shared/chunk.ts`. A sentence ends only where a space follows the period. No passage is longer than 1,200 characters.
- Services: deploy `process-document` again.
- Database: none. Files that were already uploaded keep their old passages until they are deleted and uploaded again.

## How to check it
- Upload a text file with one long paragraph that includes $340.50. In `document_chunks`, the amount is in one piece.
