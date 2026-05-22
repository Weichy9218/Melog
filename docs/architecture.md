# Melog Architecture v6

## Product Shape

Melog is a one-draft AI message courier.

The MVP takes one private, messy, hard-to-say thought and turns it into one message the user can copy to a real person today.

The active loop is:

```text
say or write it -> Melog chooses the delivery move -> user confirms one draft -> copy -> review later in history
```

Melog is not an AI friend, long-term companion, diary, therapy product, public feed, or social matching network.

The product should help the user leave the AI surface and act in a real relationship.

## Core Product Principle

Melog does not just rewrite text, and it should not ask the user to manage a workflow.

Melog decides how the message should be delivered.

Possible delivery moves:

- direct message
- soft opening
- ask for a serious conversation
- set a boundary
- ask for help
- apologize
- confess carefully
- safety interruption

The first user-visible result is always one sendable draft, plus one short decision note that explains what Melog chose.

User work is intentionally narrow:

- provide the messy thought
- edit the final outgoing text if needed
- copy / send / mark done

Melog should absorb low-value choices such as selecting a tone, choosing among multiple drafts, naming the relationship category, or deciding whether the message should be direct, soft, careful, or boundary-first. Corrections are allowed, but they must stay behind a light revision entry rather than becoming the main flow.

## MVP Scope

P0 includes:

- One Draft Composer
- editable input dock
- browser speech recognition enhancement
- live speech transcription feedback when the browser supports it
- text input as reliable baseline
- local deterministic agent
- optional Doubao text polish layer
- one sendable draft
- bounded draft revision loop inside the same session
- copy action
- archive list
- archive detail page
- high-risk safety interruption

P0 does not include:

- three rewrite options
- multi-step workspace
- open-ended chat with Melog
- full realtime voice call
- server STT
- server TTS
- public content feed
- real social matching
- native app
- payments
- RAG
- CMS
- real IM sending

P1 may include:

- stronger recipient and relationship extraction
- user-editable recipient/relationship correction
- turn detail review and export
- server STT only when a reliable provider is available
- Doubao Realtime Voice only when the key and gateway support the required voice endpoints

## Design Direction

Theme:

```text
说给 Melog，发给真人
```

The UI should feel like a soft opening-note composer.

It should not feel like:

- workflow dashboard
- chatbot
- backend system
- form wizard
- therapy room
- voice technology demo

## Layout Model

There are two visual modes.

### Start Mode

Goal: make the user start with low pressure.

Elements:

- compact top bar
- one short title
- one short subtitle
- small VoiceButton
- ComposerDock as the primary input surface

Rules:

- Do not show result sections.
- Do not show unsupported recording copy unless speech input actually fails.
- Do not force voice.
- Do not hide text input as a failure state.

### Result Mode

Goal: make the generated draft the hero.

Elements, in order:

1. DraftNote
2. CopyBar
3. DecisionBrief
4. RevisionDock
5. TranscriptDisclosure

Rules:

- The VoiceButton shrinks or disappears.
- The hero title disappears.
- The sendable draft is editable.
- Melog shows one compact decision note: delivery move, why this move, and the next real-world action.
- After copy succeeds, the decision note becomes a completion note that sends the user out of Melog and toward the real conversation.
- The user can request a next version of the same draft, but revision is visually secondary.
- Transcript is collapsed by default.
- Melog explanation must be short.
- Do not show several peer-level controls that make the user choose the product's workflow.

### Revision Mode

Goal: add continuity without turning Melog into a chat product.

The next interaction after a result is not a blank conversation. It is a bounded instruction about the current draft:

```text
too stiff -> softer version
too long -> shorter version
not like me -> more natural version
missing context -> add one reason
```

Rules:

- RevisionDock appears only after a draft exists.
- Revision instructions create another `MessageTurn` in the same `Session`.
- The previous `understanding`, `safety`, and `deliveryPlan` remain the guardrails.
- A revision may change wording, length, softness, directness, or a small reason.
- A revision must not change the recipient, intent, safety mode, or delivery move unless the user starts a new turn from the main ComposerDock.
- Do not render revision as a chat transcript.
- Do not invite open-ended emotional conversation with Melog.

## Visual Tokens

Use warm, private, low-pressure visuals.

Suggested tokens:

```css
:root {
  --background: #F8F2EA;
  --background-warm: #FFF7EE;

  --surface: rgba(255, 252, 247, 0.92);
  --surface-solid: #FFFDF9;

  --primary: #8FB8A8;
  --primary-deep: #517D6C;
  --primary-soft: #DDEBE4;

  --apricot: #F4B49D;
  --apricot-soft: #FFE2D4;

  --lavender: #B8A7D9;
  --lavender-soft: #EEE8FA;

  --text: #283044;
  --text-soft: #7C746D;
  --text-faint: #A39A91;

  --line: rgba(75, 57, 38, 0.10);

  --radius-control: 8px;
  --radius-note: 8px;
  --radius-orb: 999px;

  --shadow-note: 0 24px 80px rgba(87, 66, 44, 0.10);
  --shadow-orb: 0 20px 70px rgba(143, 184, 168, 0.32);
}
```

Background:

```css
body {
  background:
    radial-gradient(circle at 50% 8%, rgba(244, 180, 157, 0.22), transparent 34%),
    radial-gradient(circle at 18% 82%, rgba(143, 184, 168, 0.20), transparent 36%),
    radial-gradient(circle at 86% 72%, rgba(184, 167, 217, 0.10), transparent 30%),
    var(--background);
}
```

## Surfaces

Active surfaces:

- `OpeningComposer`: home page
- `ComposerDock`: speech/text input
- `DraftResult`: result mode container
- `DraftNote`: editable sendable draft
- `DecisionBrief`: compact AI decision and next-step note
- `TranscriptDisclosure`: collapsed raw input
- `Archive`: privacy-first history list
- `ArchiveTurnDetail`: full saved draft, delivery reason, understanding metadata, and raw input behind explicit navigation

## Voice Boundary

Voice is an input enhancement, not the MVP's core value.

Current MVP path:

```text
browser speech recognition -> live dock transcript -> editable input dock -> agent -> sendable draft -> optional browser speech synthesis
```

If browser speech recognition is unavailable, text input remains the normal path.

Server STT and server TTS are not part of P0.

Speech UX rules:

- VoiceButton is a helper inside ComposerDock, not the main hero.
- While listening, show live recognized text when the browser provides interim results.
- The user must be able to edit recognized text before submission.
- Do not upload browser-recorded audio to the server in P0.
- Do not show a permanent unsupported-recording warning.

## State Machines

Business state:

```ts
type SessionStatus =
  | "idle"
  | "processing"
  | "completed"
  | "risk_blocked"
  | "archived";
```

UI state:

```ts
type ComposerState =
  | "idle"
  | "listening"
  | "drafting"
  | "done"
  | "blocked"
  | "error";
```

Do not mix business state with UI events.

## Data Model

Active chain:

```text
Session
  MessageTurn[]
  EventLog[]
```

### Session

One private opening thread.

Owns:

- status
- archive title
- createdAt
- updatedAt
- one or more MessageTurns for initial draft and bounded revisions

### MessageTurn

One input-to-draft result, including follow-up revisions of the same outgoing message.

Owns:

- raw input
- input mode
- understanding metadata
- safety metadata
- delivery plan
- Melog short reason
- one sendable draft
- quality guard result
- copiedAt

For revision turns:

- `rawInput` stores the user's revision instruction.
- `inputMode` is usually `text`.
- `understanding`, `safety`, and `delivery plan` are inherited from the previous turn.
- `draftText` stores the next version of the same sendable draft.

### EventLog

Local funnel events.

Does not replace business state.

Events:

- `turn_created`
- `turn_copied`
- `turn_saved`
- `risk_detected`
- `quality_regenerated`

## Prisma Sketch

```prisma
enum SessionStatus {
  idle
  processing
  completed
  risk_blocked
  archived
}

enum InputMode {
  text
  speech
}

enum SafetyMode {
  normal
  careful
  blocked
}

model Session {
  id        String        @id @default(cuid())
  status    SessionStatus @default(idle)
  title     String?
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt

  turns     MessageTurn[]
  events    EventLog[]
}

model MessageTurn {
  id                String     @id @default(cuid())
  sessionId         String
  inputMode         InputMode  @default(text)

  rawInput          String
  normalizedInput   String?

  intent            String?
  targetPerson      String?
  relationshipType  String?
  sensitivity       String?

  emotionPrimary    String?
  emotionJson       String?

  safetyMode        SafetyMode @default(normal)
  riskLevel         String?
  riskJson          String?

  deliveryMove      String?
  deliveryGoal      String?
  deliveryStrategy  String?
  deliveryAvoidJson String?

  melogReason       String?

  draftTitle        String?
  draftText         String?
  draftMicrocopy    String?

  qualityJson       String?

  copiedAt          DateTime?
  savedAt           DateTime?
  createdAt         DateTime   @default(now())

  session           Session    @relation(fields: [sessionId], references: [id], onDelete: Cascade)
}
```

## API Boundary

Active mutation routes:

- `POST /api/turns`
- `POST /api/turns/[id]/copy`

Rules:

- Validate request payloads with Zod.
- Keep one active code path per mutation.
- Do not generate multiple rewrite options.
- Do not preserve old workflow action names.
- Do not preserve `/api/voice/turn` as an alias in pre-production.

## API Contract

### POST /api/turns

Request:

```ts
type CreateTurnRequest = {
  sessionId?: string;
  inputMode: "text" | "speech";
  text: string;
  previousTurnId?: string;
  currentDraftText?: string;
};
```

Rules:

- Initial draft requests omit `previousTurnId`.
- Revision requests must include both `sessionId` and `previousTurnId`.
- `text` is the raw thought for an initial draft and the revision instruction for a revision turn.
- `currentDraftText` lets the user revise their edited draft, not only the originally generated text.
- Revision requests reuse the previous turn's safety, intent, relationship, and delivery plan as guardrails.

Response:

```ts
type CreateTurnResponse = {
  sessionId: string;
  turnId: string;
  result: MelogTurnResult;
};
```

### POST /api/turns/[id]/copy

Request:

```ts
type CopyTurnRequest = {
  editedText?: string;
};
```

Response:

```ts
type CopyTurnResponse = {
  ok: true;
  copiedAt: string;
};
```

## Melog Agent Boundary

Stable result:

```ts
type MelogTurnResult = {
  input: {
    raw: string;
    normalized: string;
  };

  understanding: {
    intent:
      | "ask_for_help"
      | "confess_affection"
      | "decline"
      | "apologize"
      | "explain"
      | "request_meeting"
      | "set_boundary"
      | "paper_review_help"
      | "academic_exit"
      | "career_pressure"
      | "relationship_repair"
      | "unknown";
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
    move:
      | "direct_message"
      | "soft_opening"
      | "ask_for_meeting"
      | "set_boundary"
      | "safety_support";
    goal: string;
    strategy: string;
    shouldAvoid: string[];
  };

  melogReason: string;

  draft: {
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

## Agent Pipeline

Initial draft:

```text
1. normalize input
2. local safety check
3. classify intent
4. classify relationship and sensitivity
5. plan delivery move
6. generate deterministic draft
7. optionally polish with Doubao
8. run quality guard
9. regenerate or fallback if quality fails
10. save result
```

Revision turn:

```text
1. receive revision instruction
2. load previous MessageTurn in the same Session
3. reconstruct previous MelogTurnResult
4. keep safety, intent, relationship, and deliveryPlan fixed
5. revise only draft wording/length/tone/context
6. run quality guard
7. save another MessageTurn
```

## Provider Boundary

Provider selection:

- no key -> deterministic mock / local draft generator
- APIHY Doubao key -> optional text polish layer

Doubao may improve naturalness.
Doubao must not own safety, delivery plan, or quality guard.

## Quality Guard

The generated draft or revised draft must fail if:

- it changes the user's intent
- it merely paraphrases the raw input
- it is too generic
- it ignores the recipient relationship
- it uses therapy framing
- it adds pressure, manipulation, revenge, testing, or harassment
- it would not sound natural in WeChat
- it contains banned filler phrases

Revision-specific guardrails:

- keep the same intent unless the user starts a new main turn
- keep the same safety mode
- keep the same delivery move
- preserve explicit boundaries such as refusal, meeting request, apology, or affection
- never make a blocked safety turn into a normal relationship draft

Banned filler examples:

```text
我想把真实意思说清楚，同时保留分寸
我希望把这件事说清楚，也想知道你方便怎么回应
这段话里有一些还没整理好的顾虑
你真正想表达的是……
```

`你真正想表达的是` may appear only in internal understanding, not in the final sendable draft.

## Safety Invariant

- blocked risk -> create Session
- blocked risk -> create MessageTurn
- blocked risk -> log `risk_detected`
- blocked risk -> do not generate normal relationship draft
- careful mode -> generate safer delivery move, usually meeting request or soft opening
- revision turn -> inherit previous safety mode and delivery move
- blocked turn -> no RevisionDock
- generated output -> user copies manually
- Melog never sends on the user's behalf

## Style Invariant

Melog must:

- preserve the user's real intent
- avoid generic filler
- avoid diagnosis
- avoid treatment framing
- avoid "我会一直陪着你"
- avoid manipulation, pressure, revenge, harassment, or relationship testing
- produce one natural WeChat-ready draft

## Archive

Archive is privacy-first.

List item shows:

- title
- time
- recipient or relationship type
- user-facing delivery label
- copied state

Archive list does not show full raw input or full draft by default.
Archive list must not expose internal enum names such as `set_boundary`, `decline`, `friend_or_peer`, or `normal`.

Archive detail is available after an explicit click.

Detail page shows:

- saved draft
- copy state
- input mode
- recipient or relationship type
- safety mode
- intent
- delivery goal and strategy
- Melog reason
- collapsed raw input
- quality guard result

Detail page still must not imply Melog sent the message.

If a Session contains multiple MessageTurns, Archive list points to the latest turn.

Archive detail should make the saved result inspectable, and later versions may add a compact turn timeline. The timeline must still hide raw input by default.

## Intelligence Expansion

The MVP must feel smarter than a rewrite tool by making the delivery move visible.

Minimum intelligence signals:

- identify recipient and relationship type when recoverable from the input
- classify the intent before drafting
- route sensitive academic or work decisions to `ask_for_meeting`
- route boundaries to `set_boundary`
- route high-risk content to `safety_support`
- explain the delivery decision in one short sentence
- reject drafts that merely paraphrase the raw input
- support follow-up draft instructions such as "shorter", "softer", "more direct", "more like me", and "add one reason"
- keep follow-up changes bounded to the same outgoing message

When model polish is used, local rules remain the source of truth. The model may improve wording but must not change intent, safety mode, or delivery move.

## Current Non-Goals

- full realtime voice call
- server STT
- server TTS
- long-term AI companionship
- public content feed
- real social matching
- native mobile app
- payment
- CMS
- vector database or RAG
- real IM sending
