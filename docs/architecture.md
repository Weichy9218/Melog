# Melog Architecture

## Product Shape

Melog is an AI message courier. It turns one private, messy, hard-to-say thought into one message the user can send to a real person today.

The MVP is intentionally narrow:

```text
write down -> feel understood -> generate sendable drafts -> copy / mark sent -> review
```

The product is complete only when it helps the user leave the AI workspace and act in a real relationship. It is not a diary app, AI friend, companion bot, therapy product, public content feed, or social matching network.

## Design Direction

Theme: `说给真人`

The UI should feel like a warm task workspace, not an AI clinic or chat room.

- Layout: vertical workflow cards, no chat timeline.
- Density: calm and mobile-first, but action-oriented.
- Palette: cream background, mist green primary, warm apricot accent, soft purple only as a secondary hint.
- Shape: 8px radius or less; no nested cards; page sections are unframed bands or single workflow surfaces.
- Copy: low-pressure, emotionally literate, and explicit that Melog does not send messages for the user.
- AI label: every generated summary or draft must be marked as AI-generated and user-confirmed before sending.

Main visual tokens live in [app/globals.css](/Users/weichy/code/Melog/app/globals.css).

## Current Surfaces

- `Home`: fast start, scene shortcuts, latest private sessions.
- `Session Workspace`: one end-to-end opening task.
- `Safety`: high-risk interruption, no normal rewriting.
- `Archive`: privacy-first list with status, scene, recipient type, time, action state, and review state.

There are no legacy route aliases. If a route no longer belongs to the current product model, delete it and fix the caller.

## State Machine

`Session.status` is the business stage, not a click event log.

```ts
type SessionStatus =
  | "intake"
  | "risk_blocked"
  | "drafts_ready"
  | "ready_to_send"
  | "action_logged"
  | "reviewed";
```

- `intake`: raw log exists; no generated result yet.
- `risk_blocked`: high-risk content has stopped the normal flow.
- `drafts_ready`: risk check, emotion summary, and rewrite options are ready.
- `ready_to_send`: the user selected or edited a draft.
- `action_logged`: the user copied, saved, or marked the message as sent.
- `reviewed`: the user submitted a review card.

Events live in `EventLog`:

- `raw_log_created`
- `risk_detected`
- `rewrite_generated`
- `rewrite_selected`
- `message_edited`
- `message_copied`
- `marked_sent`
- `review_submitted`
- `growth_artifact_created`

## Data Model

Core chain:

```text
Session
  RawLog
  RiskCheck
  EmotionSummary
  RewriteOption[]
  SessionSelection
  ActionRecord
  ReviewRecord
  EventLog[]
```

Model ownership:

- `Session`: one opening task; stores scene, recipient type, desired tone, and current status.
- `RawLog`: private original text. Do not show it in lists by default.
- `RiskCheck`: safety audit result with level, categories, and reason.
- `EmotionSummary`: one short understanding summary, emotions JSON, user need, gentle next step.
- `RewriteOption`: generated sendable options. They are candidates, not final truth.
- `SessionSelection`: selected and edited final draft. This is the source of truth for the outgoing message.
- `ActionRecord`: the real action marker: save, copy, sent, target label, and channel.
- `ReviewRecord`: result, user feeling, next step, and AI review card.
- `EventLog`: local funnel events, not a replacement for business state.

## Server Actions

Current mutation surface:

- `createSessionAction(formData)`
- `regenerateRewritesAction(formData)`
- `selectRewriteAction(formData)`
- `updateSelectedDraftAction(sessionId, content)`
- `saveForLaterAction(input)`
- `recordCopyAction(input)`
- `markSentAction(input)`
- `submitReviewAction(formData)`
- `deleteSessionAction(formData)`

Rules:

- Validate every form or client payload with Zod.
- Keep one active code path per mutation.
- Do not keep old action names as compatibility aliases.
- If a schema or route changes during MVP, update callers and tests instead of preserving fallback branches.

## AI Boundary

Stable AI interface:

- `detectRisk(rawText)`
- `analyzeEmotion(rawText, contextMeta)`
- `generateRewrites(rawText, contextMeta, analysis)`
- `generateReviewSummary(reviewInput)`

Safety invariant:

- high risk -> create `Session`, `RawLog`, `RiskCheck`, log event, redirect to `Safety`
- high risk -> do not create normal `EmotionSummary` or `RewriteOption`
- generated output -> user must confirm before sending

Style invariant:

- warm but not dependent
- no diagnosis
- no treatment framing
- no "I will always be here"
- no manipulation, revenge, harassment, or excessive testing of relationships

## Cleanliness Policy

This repo optimizes for a clean MVP architecture over backwards compatibility.

- Delete compatibility code once the product model changes.
- Let breakage reveal real callers, then fix those callers directly.
- Do not preserve old routes, enum states, action names, empty migrations, or duplicate docs "just in case".
- Keep migration history simple during pre-production local SQLite development.
- Compatibility layers are allowed only when they protect real external users or persisted production data; name the removal condition in code or docs.

## Current Non-Goals

- Long-term AI companionship
- Public content feed
- Real social matching
- Native mobile app
- Payment
- CMS
- Vector database or RAG
- Real IM sending
