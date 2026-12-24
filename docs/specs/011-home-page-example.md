# Spec 011: Match the home page to the sample files

**Status:** changed in the code on 2026-12-23. Not online yet, and not yet tested with real accounts.

## Goal
The home page example said $1,240, but the sample files say $425.

## What the user sees
The example says "$425: $340 on pizza and $85 on decorations."

## Changes
- Code: `src/app/page.tsx`.
- Database, services and keys: none.

## How to check it
- Open the home page and wait two seconds. The example answer says $425.
