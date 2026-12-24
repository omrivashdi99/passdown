# Spec 005: Download the guide as a PDF

**Status:** done on 2026-12-20 (commits `89e8fe3` and `8ac57a8`)

*This spec was written after the change, from the commit and the code.*

## Goal
Let a leader save, print or send the guide outside the app.

## What the user sees
A **Download PDF** button on the Handover guide tab. It opens the browser's print window, where the person chooses Save as PDF. Only the guide is printed.

## Changes
- Code: a button in `GuideTab.tsx`, and print styles in `globals.css` that hide the rest of the page.
- Database, services and keys: none.

## How to check it
- Click the button: the preview shows the guide without the menu and buttons.
