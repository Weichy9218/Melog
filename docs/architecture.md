# Melog Architecture v5

## Product Shape

Melog is a voice-first AI message courier.

The MVP takes one private, messy, hard-to-say thought and turns it into one message the user can copy to a real person today.

The active loop is:

```text
say it -> Melog understands the relationship -> get one sendable note -> copy -> review in history
```

Melog is not an AI friend, long-term companion, diary, therapy product, public feed, or social matching network. The product should help the user leave the AI surface and act in a real relationship.

## Core Product Principle

Melog does not just rewrite text.

Melog decides how the message should be delivered:

- direct message
- soft opening
- ask for a serious conversation
- set a boundary
- safety interruption

The first user-visible result is always one sendable note.

## Design Direction

Theme: `说给 Melog，发给真人`

The UI should feel like a soft voice note composer, not a workflow dashboard, chatbot, backend system, or therapy room.

### Layout

There are two visual modes:

1. `Start Mode`
   - Large Voice Orb
   - one short prompt
   - one editable input dock that also receives speech-recognition text

2. `Result Mode`
   - Voice Orb shrinks
   - sendable note becomes the primary surface
   - final sendable draft is editable before copy
   - Melog's short explanation appears below
   - transcript is collapsed by default

No workflow stepper.
No three-option rewrite grid.
No large permanent form.
No unsupported-recording message unless recording is actually unavailable.

### Visual Tokens

Use a warm cream background, mist green primary, warm apricot accent, and soft purple only as a small hint.

Surfaces should be soft and spacious.

Use separate radius tokens:

- small controls: `10px`
- sendable note: `24px`
- Voice Orb: circular

## Surfaces

Active surfaces:

- `VoiceNoteComposer`: home page, recorder, editable input dock, result mode
- `Voice Turn API`: accepts audio or text, runs the Melog agent, saves the turn
- `Archive`: privacy-first list of turns

## Voice Provider Boundary

Provider selection:

- `MELOG_VOICE_PROVIDER=mock` -> deterministic local provider for tests and demos
- `apihy_BASE_URL` + `apihy_API_KEY_doubao` -> APIHY Doubao text provider
- no external key -> deterministic local provider

The current APIHY Doubao key supports OpenAI-compatible `chat/completions`, but does not expose usable OpenAI-compatible `audio/transcriptions` or `audio/speech` endpoints.

Therefore the MVP voice path is:

```text
browser Web Speech API -> editable input dock -> Doubao text polish layer -> editable sendable draft -> browser speechSynthesis
```

When browser speech recognition is unavailable, the same input dock remains available instead of pretending that server STT worked.

Doubao is intentionally a copy-polish layer only. Local code owns intent classification, safety, delivery plan, and quality guard so model JSON drift cannot change product behavior.

## State Machine

`Session.status` is the business stage:

```ts
type SessionStatus =
  | "idle"
  | "processing"
  | "completed"
  | "risk_blocked"
  | "archived";
```

UI state is separate:

```ts
type ComposerState =
  | "idle"
  | "permission_needed"
  | "listening"
  | "uploading"
  | "thinking"
  | "speaking"
  | "done"
  | "blocked"
  | "error";
```

## Data Model

Active chain:

```text
Session
  VoiceTurn[]
  EventLog[]
```

`VoiceTurn` owns:

- transcript
- intent
- relationship metadata
- emotion metadata
- safety mode
- delivery plan
- Melog short reply
- one sendable message
- quality guard result
- copy timestamp

## API Boundary

Active mutations:

- `POST /api/voice/turn`
- `POST /api/sessions/[id]/copy`

Rules:

- Validate request payloads with Zod.
- Keep one active code path per mutation.
- Do not generate multiple rewrite options.
- Do not keep old action names as compatibility aliases.
- Do not expose old workflow routes in the voice-first product.

## Melog Agent Boundary

Stable result:

```ts
type MelogVoiceAgentResult = {
  transcript: string;
  understanding: {
    intent: string;
    targetPerson?: string;
    relationshipType?: string;
    emotionPrimary: string;
    emotionSecondary: string[];
    sensitivity: "low" | "medium" | "high";
    oneLineRead: string;
  };
  safety: {
    mode: "normal" | "careful" | "blocked";
    riskLevel: "low" | "medium" | "high";
    shouldBlock: boolean;
    reason?: string;
  };
  deliveryPlan: {
    goal: string;
    strategy: string;
    shouldAvoid: string[];
    firstMove:
      | "send_direct_message"
      | "ask_for_meeting"
      | "soft_opening"
      | "set_boundary"
      | "safety_support";
  };
  voiceReply: {
    text: string;
    audioBase64?: string;
    audioUrl?: string;
  };
  sendable: {
    title: string;
    text: string;
    microcopy: string;
  };
  quality: {
    preservesUserIntent: boolean;
    notJustParaphrase: boolean;
    notTooGeneric: boolean;
    relationshipAware: boolean;
    sendableInWechat: boolean;
    shouldRegenerate: boolean;
  };
  ui: {
    mood: "soft" | "warm" | "careful" | "celebrate" | "safety";
    suggestedTitle: string;
  };
};
```

## Safety Invariant

- blocked risk -> create Session, create VoiceTurn, log event, return safety result
- blocked risk -> do not generate normal relationship rewrite text
- careful mode -> generate safer delivery strategy, usually a meeting request or softer opening
- generated output -> user copies manually; Melog never sends on the user's behalf

## Style Invariant

- preserve the user's real intent
- do not merely paraphrase raw input
- do not use generic filler
- do not diagnose
- do not use therapy framing
- do not say "我会一直陪着你"
- do not manipulate, pressure, test, revenge, or harass
- produce one natural WeChat-ready message

## Current Non-Goals

- full realtime voice call
- long-term AI companionship
- public content feed
- real social matching
- native mobile app
- payment
- CMS
- vector database or RAG
- real IM sending
