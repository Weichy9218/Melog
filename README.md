# Melog（说了吗）

Melog 是一个 AI 递话员：把“说不出口的话”整理成“今天能发给真人的话”。

MVP 只跑一个闭环：

```text
写下 -> 被理解 -> 生成可发送话术 -> 复制/标记已发送 -> 复盘
```

Melog 不是 AI 朋友、AI 恋人、长期陪聊或心理治疗产品。目标不是让用户留在 AI 里，而是帮助用户完成一次真实开口。

## Product Boundary

北极星指标：真实开口次数，也就是用户完成一次复制或标记已发送的 Session 数。

包含：

- Home 快速入口和快捷场景
- Session Workspace
- 私密 Raw Log
- Risk Check 和 Safety 拦截
- Emotion Summary
- 轻松版、正式版、真诚版三种话术
- 选择、编辑、复制、保存
- 标记已发送
- Review Record 和复盘卡
- 隐私优先 Archive
- 本地 EventLog

不包含：

- 公开内容流
- 真实用户匹配
- 真实 IM 发送
- 支付
- 原生移动端
- 向量数据库 / RAG
- CMS
- 长期 AI 陪聊

## Design

主题：`说给真人`

界面是温柔的任务工作区，不是聊天窗口，也不是 AI 心理诊所。

- cream background
- mist green primary
- warm apricot accent
- soft purple as a small hint
- vertical workflow cards
- privacy-first archive
- AI-generated label on generated content

设计和架构细节见 [docs/architecture.md](/Users/weichy/code/Melog/docs/architecture.md)。

## Tech Stack

- Next.js 15 App Router
- React 19
- TypeScript
- Tailwind CSS
- Prisma + SQLite
- Zod
- Server Actions
- Playwright smoke tests

## Local Setup

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:init
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm run typecheck
npm run lint
npm run build
npm run test:smoke
```

`test:smoke` initializes SQLite, builds the production app, starts the local server, and covers:

- low-risk full loop
- high-risk safety interruption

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

`Session.status`:

- `intake`
- `risk_blocked`
- `drafts_ready`
- `ready_to_send`
- `action_logged`
- `reviewed`

## Server Actions

- `createSessionAction`
- `regenerateRewritesAction`
- `selectRewriteAction`
- `updateSelectedDraftAction`
- `saveForLaterAction`
- `recordCopyAction`
- `markSentAction`
- `submitReviewAction`
- `deleteSessionAction`

The MVP keeps one active code path. Old aliases, old route redirects, empty migrations, and fallback branches should be deleted rather than preserved for speculative compatibility.

## AI Layer

`lib/ai.ts` exposes:

- `detectRisk(rawText)`
- `analyzeEmotion(rawText, contextMeta)`
- `generateRewrites(rawText, contextMeta, analysis)`
- `generateReviewSummary(reviewInput)`

If `OPENAI_API_KEY` or `LLM_API_KEY` is absent, Melog uses deterministic mock output so the local MVP still runs end to end.

High-risk content creates the session and risk check, then routes to Safety without generating normal rewrite options.

## Project Map

```text
app/
  actions/session-actions.ts
  (main)/
    page.tsx
    archive/page.tsx
    sessions/new/page.tsx
    sessions/[id]/page.tsx
    sessions/[id]/safety/page.tsx
components/
  action-form.tsx
  rewrite-choice.tsx
  ui/
lib/
  ai.ts
  constants.ts
  events.ts
  prisma.ts
  validation.ts
prisma/
  schema.prisma
  migrations/20260521000000_init/migration.sql
  init-db.ts
  seed.ts
tests/
  e2e/mvp-flow.spec.ts
docs/
  architecture.md
```
