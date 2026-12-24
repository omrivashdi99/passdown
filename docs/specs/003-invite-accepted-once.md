# Spec 003: Accept an invite only once

**Status:** done on 2026-12-20 (commit `8fa239d`)

*This spec was written after the change, from the commit and the code.*

## Goal
Fix a bug. The page could try to accept the same invite twice, and the second try showed an error to someone who had just joined.

## What the user sees
The invite link opens the club's guide. Opening the link again opens the club instead of showing an error.

## Changes
- Code: `src/components/InviteView.tsx` accepts the invite once. If the invite was already used, it checks whether this person is a member and opens the club.
- Database: uses `invite_club_if_member()` from [spec 002](002-document-path-check.md).

## How to check it
- Open an invite as the invited person: the club opens.
- Open the same link again: the club opens.
- Open a used link as someone else: an error appears.
