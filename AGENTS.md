# AGENTS.md

## Project Mission

Melog is an AI message courier. The MVP helps a user turn one private, messy, hard-to-say thought into one message they can send to a real person today.

Primary loop:

```text
write down -> feel understood -> generate sendable drafts -> copy / mark sent -> review
```

The product is not an AI friend, long-term companion, diary, therapy product, public content feed, or social matching network.

## Working Language

- Prefer Chinese for synthesis, trade-offs, product decisions, and final summaries.
- Keep technical identifiers, APIs, file paths, and test commands in English.

## Architecture Source Of Truth

Read these before structural edits:

1. `docs/architecture.md`
2. `README.md`
3. `prisma/schema.prisma`
4. `tests/e2e/mvp-flow.spec.ts`

If implementation and docs disagree, update `docs/architecture.md` first, then synchronize `README.md`, then change code.

## Clean MVP Rule

Do not preserve compatibility at the cost of system cleanliness during this pre-production MVP.

- Delete old route aliases instead of redirecting them forever.
- Delete old action names instead of exporting compatibility aliases.
- Delete obsolete enum states, empty migrations, fallback branches, and duplicate docs.
- If cleanup breaks a caller, fix that caller directly.
- Let `typecheck`, `lint`, `build`, and smoke tests expose the real breakpoints.
- Add compatibility only when it protects real external users or production persisted data. If added, document what it protects and when to remove it.

This rule came from the MVP state-machine rewrite: keeping old paths and aliases made the system look safer but weakened the product boundary.

## Design Rule

Preserve the `说给真人` aesthetic:

- warm task workspace, not chat UI
- vertical workflow cards
- privacy-first archive
- cream / mist green / warm apricot palette
- soft purple only as a small hint
- 8px radius or less
- no nested cards
- no marketing hero that delays the actual task
- AI-generated content must be labeled and user-confirmed before sending

When changing UI, update existing surfaces in place. Do not append parallel versions of the same interface.

## Engineering Rules

- Keep one active code path.
- Prefer explicit, readable code over clever abstractions.
- Use Zod at Server Action boundaries.
- Keep `Session.status` as business stage only; use `EventLog` for click/action events.
- `SessionSelection.editedContent` is the source of truth for the final outgoing message.
- High-risk content must route to Safety and must not generate normal rewrite options.
- Archive must not show Raw Log body by default.

## Verification

Before handoff after code changes, run the strongest practical checks:

```bash
npm run typecheck
npm run lint
npm run build
npm run test:smoke
```

Use narrower checks only when the change is documentation-only or the full suite is blocked; state what was not verified.
