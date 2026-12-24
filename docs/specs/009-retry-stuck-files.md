# Spec 009: Retry a stuck file

**Status:** changed in the code on 2026-12-23. Not online yet, and not yet tested with real accounts.

## Goal
If reading a file was interrupted, it stayed on Processing with no way to try again.

## What the user sees
After 3 minutes on Processing, the file shows "This is taking too long. Click Retry." and a **Retry** button.

## Changes
- Code: `src/components/club/FilesTab.tsx`.
- Database, services and keys: none.

## How to check it
- A new upload shows no Retry button.
- For a file that has been on Processing for over 3 minutes, Retry reads it again and it becomes Ready.
