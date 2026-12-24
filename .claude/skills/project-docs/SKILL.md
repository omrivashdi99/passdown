---
name: project-docs
description: Keep PassDown's documentation book (docs/, a Quarto book) up to date. Use after any change to the app's features, code, database, services, keys, setup or deployment; before every push; when writing a spec for a change; when making a release; and when the user asks about the docs.
---

# The documentation book (docs/)

All of PassDown's documentation is a Quarto book in `docs/`. Its chapters are Markdown files listed in `docs/_quarto.yml`. The book is not published: never turn on GitHub Pages for it, and never copy `docs/_book/` into `public/`.

## Which file holds what

| File | Holds |
|---|---|
| docs/prd.md | Problem, users, numbered requirements, limits, business model, future versions |
| docs/user-guide.md | How to use the app |
| docs/installation-guide.md | How to install the app from scratch, with or without sample data |
| docs/developer-guide.md | Architecture, code map, database and RLS, decisions, known problems, testing |
| docs/specs/NNN-name.md | One spec for each change |
| docs/releases.md | Every release tag, newest first |

## Before a change

1. Write a spec with the next number and add it to `docs/_quarto.yml`.
2. Show it to the user. Change code only after they approve it.

## After a change, and before every push

1. Look at what changed: `git status` and `git diff --stat main...HEAD`.
2. Update every document the change touches:
   - a feature: user guide, PRD and the spec's status;
   - a table, column or RLS rule: developer guide;
   - a service, key or setup step: installation guide, and `supabase/seed.sql` if needed;
   - a design choice: a dated line in the developer guide's decisions;
   - a fixed problem: remove it from the known problems and limits.
3. Run `quarto render docs` and fix every warning.
4. Tell the user what you updated.

## A release

When the user asks: list the changes since the last tag, propose a name such as `v1.0-shortDescription`, update `docs/releases.md`, commit, create an annotated tag, and push both.

## Rules

- Never write a key, password or token in any document.
- Never invent the reason for a decision. Ask the team.
- Write the installation guide for someone who has none of our accounts.
