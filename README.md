# Melog（说了吗）

Melog 是一个 one-draft AI 递话员。

你说或写一段乱的、私密的、说不出口的话。
Melog 会判断对象、关系、情绪和分寸，把它整理成今天可以发给真人的一条消息。

```text
说/写给 Melog -> Melog 选择递法 -> 你确认一条草稿 -> 复制给真人
```

Melog 不是 AI 朋友、AI 恋人、长期陪聊或心理治疗产品。
它的目标不是让用户留在 AI 里，而是帮助用户完成一次真实开口。

Melog 应该替用户承担低价值判断：语气该软还是直接、是不是要先约谈、是否需要边界优先、哪些解释该删掉。用户只负责三件事：把真实想法放进来、确认最终文字、复制发给真人。

## MVP

当前 MVP 只做一件事：

> 把一句乱话变成一条能发给真人的消息。

包含：

- 单屏 One Draft Composer
- 可编辑输入 Dock
- 浏览器语音识别增强能力
- 文字输入作为稳定主入口
- `POST /api/turns`
- 同一个 session 内继续调整当前 draft
- mock provider，无 API key 也能演示
- Doubao text polish provider when APIHY key is present
- Melog agent:
  - 意图识别
  - 关系边界判断
  - 情绪理解
  - 递话策略
  - 质量自检
- 一条可编辑、可复制的 sendable draft
- RevisionDock：更柔和 / 更直接 / 短一点 / 更像我 / 加一句原因
- careful mode for sensitive conversations
- high-risk safety interruption
- privacy-first Archive
- local EventLog

不包含：

- 三版话术选择
- 多步骤 Session Workspace
- 开放式 AI 聊天
- 公开内容流
- 真实用户匹配
- 真实 IM 发送
- 支付
- 原生移动端
- 向量数据库 / RAG
- CMS
- 长期 AI 陪聊
- 完整实时语音通话

## Product Boundary

北极星指标：

```text
用户复制一次 Melog 生成的 sendable draft。
```

Melog 不追求用户聊得久。
Melog 追求用户更快走向真人。

## Design

主题：

```text
说给 Melog，发给真人
```

界面不是聊天窗口、后台系统、工作流面板或 AI 心理诊所。
界面应该像一张柔软的开口草稿纸。

### Start Mode

- 一句低压力标题
- 一个小型语音按钮
- 一个可编辑 Composer Dock
- 文字输入是稳定主入口
- 语音输入是增强入口

### Result Mode

- sendable draft 置顶
- draft 可编辑
- copy / listen / restart
- Melog decision brief: 一句话说明它选择了哪种递法和下一步
- 复制成功后进入完成态：提醒用户离开 Melog，去真实对话里粘贴发送
- bounded revision loop for the current draft
- transcript collapsed by default
- revision 是轻入口，不是第二个主流程

### Revision Loop

Melog 支持对当前 draft 继续给指令：

```text
太硬了 -> 更柔和一点
太长了 -> 短一点
不像我 -> 更自然一点
少了原因 -> 加一句原因
```

这不是聊天窗口。Revision 会在同一个 `Session` 里创建新的 `MessageTurn`，但沿用上一版的 safety、intent、relationship 和 delivery plan。

## Voice Boundary

当前 MVP 不宣称拥有完整服务端语音链路。

当前语音路径：

```text
browser speech recognition -> editable input dock -> Melog agent -> sendable draft -> browser speech synthesis
```

如果浏览器不支持语音识别，用户仍然可以直接打字。

当前 APIHY Doubao key 支持 text chat completions。
它不提供当前可用的 OpenAI-compatible server STT/TTS。

因此：

- Doubao 只作为 copy polish layer
- local code owns safety
- local code owns intent classification
- local code owns delivery planning
- local code owns quality guard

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

`test:smoke` covers:

- ordinary request
- affection confession
- boundary / decline
- advisor academic-exit careful mode
- paper rejection review-help careful mode
- high-risk safety interruption
- draft revision continuity
- copy recording
- archive privacy list
- archive 不暴露内部 enum labels

## Data Model

```text
Session
  MessageTurn[]
  EventLog[]
```

`MessageTurn` stores:

- raw input
- input mode
- understanding metadata
- safety mode
- delivery plan
- one sendable draft
- quality result
- copy timestamp

同一个 `Session` 可以有多个 `MessageTurn`：第一条是初始 draft，后续 turn 是对同一条 outgoing message 的 bounded revisions。

## API Layer

Active mutation routes:

- `POST /api/turns`
- `POST /api/turns/[id]/copy`

`POST /api/turns` also handles bounded revisions:

```ts
type CreateTurnRequest = {
  sessionId?: string;
  inputMode: "text" | "speech";
  text: string;
  previousTurnId?: string;
  currentDraftText?: string;
};
```

Initial draft requests omit `previousTurnId`; revision requests include `sessionId` and `previousTurnId`.

No legacy voice route aliases should remain in pre-production.

## Project Map

```text
app/
  api/
    turns/route.ts
    turns/[id]/copy/route.ts
  (main)/
    page.tsx
    archive/page.tsx

components/
  composer/
    opening-composer.tsx
    composer-dock.tsx
    voice-button.tsx
    draft-result.tsx
    draft-note.tsx
    decision-brief.tsx
    revision-dock.tsx
    transcript-disclosure.tsx
    copy-bar.tsx
    safety-result.tsx

hooks/
  use-speech-input.ts
  use-turn-submit.ts
  use-speech-player.ts

lib/
  melog-agent/
    run-agent.ts
    schema.ts
    classify.ts
    delivery-plan.ts
    quality-guard.ts
    safety.ts
    prompt.ts
  providers/
    mock-provider.ts
    doubao-polish-provider.ts
  events.ts
  prisma.ts

prisma/
  schema.prisma

tests/
  e2e/mvp-flow.spec.ts

docs/
  architecture.md
```
