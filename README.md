# Melog（说了吗）

Melog 是一个 voice-first AI 递话员。

你说一段乱的、私密的、说不出口的话。
Melog 会听懂关系、情绪和分寸，把它整理成一条今天可以发给真人的消息。

```text
说给 Melog -> 被听懂 -> 得到一条能发的话 -> 复制给真人
```

Melog 不是 AI 朋友、AI 恋人、长期陪聊或心理治疗产品。
它的目标不是让用户留在 AI 里，而是帮助用户完成一次真实开口。

## MVP

包含：

- 单屏 Voice Note Composer
- 浏览器录音
- 可编辑输入草稿台
- `POST /api/voice/turn`
- mock voice provider
- APIHY Doubao text provider when `apihy_API_KEY_doubao` is present
- Melog agent：意图识别、关系边界、情绪理解、表达策略、自检
- 一条可复制 sendable note
- careful mode for sensitive conversations
- high-risk safety interruption
- privacy-first Archive
- local EventLog

不包含：

- 三版话术选择
- 多步骤工作台
- 公开内容流
- 真实社交匹配
- 真实 IM 发送
- 支付
- 原生移动端
- 向量数据库 / RAG
- CMS
- 长期 AI 陪聊

## Design

主题：`说给 Melog，发给真人`

界面是一张柔软的语音便签，不是聊天窗口、后台系统或 AI 心理诊所。

Start Mode:

- one title
- one Voice Orb
- one editable input dock

Result Mode:

- one sendable note first
- editable final draft
- copy / listen / retry
- Melog short explanation
- transcript collapsed by default

## Tech Stack

- Next.js 15 App Router
- React 19
- TypeScript
- Tailwind CSS
- Prisma + SQLite
- Zod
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

- ordinary request
- affection confession
- boundary/decline
- advisor academic-exit careful mode
- high-risk safety interruption

## Data Model

```text
Session
  VoiceTurn[]
  EventLog[]
```

`VoiceTurn` stores transcript, relationship metadata, safety mode, delivery plan, one sendable note, quality result, and copy timestamp.

## API Layer

- `POST /api/voice/turn`
- `POST /api/sessions/[id]/copy`

No API key is required for the local MVP. The mock provider returns deterministic, intent-preserving results.

If `apihy_BASE_URL` and `apihy_API_KEY_doubao` are present, Melog uses the Doubao text model as a controlled copy-polish layer. Local classification, safety, delivery plan, and quality guard remain deterministic.

Current voice boundary:

- speech input: browser Web Speech API when available, otherwise the same input dock
- server STT: not available through the current APIHY Doubao key
- speech reply: browser `speechSynthesis`
- server TTS: not available through the current APIHY Doubao key
