# Spec 008: An Owner invite can promote a member

**Status:** changed in the code on 2026-12-23. Not online yet, and not yet tested with real accounts.

## Goal
A member who opened an Owner invite stayed a member, and the invite was used up.

## What the user sees
The person becomes an owner. A Member invite never lowers an owner to member.

## Changes
- Database: a new migration, `20261223000000_invite_can_promote.sql`, replaces the `accept_invite` function.
- Code, services and keys: none.

## How to check it
- Invite a person as Member, and accept.
- Invite the same person as Owner, and accept. Members now shows them as Owner.
- Send an owner a Member invite. They stay an owner.
