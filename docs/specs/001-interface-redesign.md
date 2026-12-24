# Spec 001: Interface redesign

**Status:** done on 2026-12-20 (commit `9883f9b`)

*This spec was written after the change, from the commit and the code.*

## Goal
Give every screen one consistent look, and explain the product better on the home page.

## What the user sees
A new home page with a product preview, four steps and pricing. Consistent colors, buttons and icons, and small animations. People who ask their device for less motion get less.

## Changes
- Code: shared pieces in `src/components/ui.tsx` and `src/components/motion.tsx`, styles in `globals.css`, and updated screens.
- New package: `motion`, for animations.
- Database, services and keys: none.

## How to check it
- Open every page on a computer and on a phone. Nothing overlaps or scrolls sideways.
- Every feature works as before.
