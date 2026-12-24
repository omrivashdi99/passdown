# Spec 010: Keep the saved answer while editing

**Status:** live since 2026-12-23. Tested on the live site.

## Goal
Clicking Edit deleted the saved answer straight away.

## What the user sees
Edit opens the saved answer in a box, with **Save answer** and **Cancel**. The old answer stays until a new one is saved.

## Changes
- Code: `src/components/club/GapsTab.tsx`.
- Database, services and keys: none.

## How to check it
- Click Edit, then Cancel. The old answer is still there.
- Click Edit, reload the page. The old answer is still there.
- Click Edit, change the text and save. The new answer appears.
