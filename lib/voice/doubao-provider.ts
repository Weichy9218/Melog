import type { VoiceProvider } from "@/lib/voice/provider";
import { runMelogAgent } from "@/lib/melog-agent/run-agent";
import { melogVoiceAgentResultSchema, type MelogVoiceAgentResult } from "@/lib/melog-agent/schema";

export function hasDoubaoConfig() {
  return Boolean(getDoubaoApiKey() && getDoubaoBaseUrl());
}

export const doubaoVoiceProvider: VoiceProvider = {
  async runTurn(input) {
    if (input.mode === "voice") {
      throw new Error("provider_stt_unavailable");
    }

    const transcript = input.text?.trim();

    if (!transcript) {
      throw new Error("missing_transcript");
    }

    try {
      return await runDoubaoAgent(transcript);
    } catch (error) {
      console.warn("[melog] Doubao agent failed, falling back to deterministic local agent.", error);
      return runMelogAgent(transcript);
    }
  },
};

function getDoubaoBaseUrl() {
  return (process.env.apihy_BASE_URL || process.env.APIHY_BASE_URL || process.env.DOUBAO_BASE_URL || "").trim().replace(/\/$/, "");
}

function getDoubaoApiKey() {
  return (process.env.apihy_API_KEY_doubao || process.env.APIHY_API_KEY_DOUBAO || process.env.DOUBAO_API_KEY || process.env.VOLCENGINE_API_KEY || "").trim();
}

async function runDoubaoAgent(transcript: string): Promise<MelogVoiceAgentResult> {
  const baseUrl = getDoubaoBaseUrl();
  const apiKey = getDoubaoApiKey();
  const model = process.env.DOUBAO_MODEL || process.env.APIHY_DOUBAO_MODEL || "doubao-seed-2-0-lite-260215";

  if (!baseUrl || !apiKey) {
    return runMelogAgent(transcript);
  }

  const baseResult = await runMelogAgent(transcript);

  if (baseResult.safety.shouldBlock) {
    return baseResult;
  }

  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), 18_000);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    signal: abortController.signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            "你是 Melog 的文案润色层。只能基于给定的意图、关系、delivery plan 改写一条自然微信消息。不要改变目标，不要添加新任务，不要输出 Markdown，只输出 JSON。",
        },
        {
          role: "user",
          content: JSON.stringify({
            transcript,
            understanding: baseResult.understanding,
            safety: baseResult.safety,
            deliveryPlan: baseResult.deliveryPlan,
            requiredShape: {
              voiceReplyText: "最多 45 个汉字",
              sendableTitle: "短标题",
              sendableText: "一条可直接复制发给真人的微信消息",
              sendableMicrocopy: "一句解释为什么这样递",
            },
            baseline: {
              voiceReplyText: baseResult.voiceReply.text,
              sendableTitle: baseResult.sendable.title,
              sendableText: baseResult.sendable.text,
              sendableMicrocopy: baseResult.sendable.microcopy,
            },
          }),
        },
      ],
    }),
  }).finally(() => clearTimeout(timeout));

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`doubao_chat_failed:${response.status}:${body.slice(0, 300)}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("doubao_empty_content");
  }

  const parsedJson = parseJsonObject(content) as Partial<{
    voiceReplyText: string;
    sendableTitle: string;
    sendableText: string;
    sendableMicrocopy: string;
  }>;
  const repairedResult = {
    ...baseResult,
    transcript,
    voiceReply: {
      ...baseResult.voiceReply,
      text: pickText(parsedJson.voiceReplyText, baseResult.voiceReply.text, 80),
    },
    sendable: {
      title: pickText(parsedJson.sendableTitle, baseResult.sendable.title, 40),
      text: pickText(parsedJson.sendableText, baseResult.sendable.text, 1600),
      microcopy: pickText(parsedJson.sendableMicrocopy, baseResult.sendable.microcopy, 80),
    },
  };

  const parsed = melogVoiceAgentResultSchema.parse(repairedResult);

  return {
    ...parsed,
    quality: baseResult.quality,
  };
}

function parseJsonObject(content: string) {
  try {
    return JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*\}/);

    if (!match) {
      throw new Error("doubao_json_missing");
    }

    return JSON.parse(match[0]);
  }
}

function pickText(value: unknown, fallback: string, maxLength: number) {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();

  if (!trimmed || trimmed.length > maxLength) {
    return fallback;
  }

  return trimmed;
}
