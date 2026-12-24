# Spec 002: A file must be in its own club's folder

**Status:** done on 2026-12-20 (commit `3613cb7`)

*This spec was written after the change, from the commit and the code.*

## Goal
Close a security gap. A member could add a document row that pointed to another club's file.

## What the user sees
Nothing. Normal uploads work as before.

## Changes
- Database: a new migration, `20261221000000_documents_path_check.sql`. The insert rule on `documents` now also requires the storage path to start with the club's own ID.
- The same migration adds `invite_club_if_member()`, used by [spec 003](003-invite-accepted-once.md).
- Services and keys: none.

## How to check it
- Upload a file normally: it becomes Ready.
- Try to add a row for club A with a path in club B's folder: the database refuses it.
