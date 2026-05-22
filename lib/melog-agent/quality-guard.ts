import type { MelogVoiceAgentResult } from "@/lib/melog-agent/schema";

const genericPhrases = [
  "我想把真实想法说清楚",
  "同时保留分寸",
  "让对方知道可以怎样回应",
  "我想跟你说一件事",
  "我可能还没有整理得特别好",
];

export function runQualityGuard(result: Omit<MelogVoiceAgentResult, "quality">): MelogVoiceAgentResult["quality"] {
  const sendable = result.sendable.text;
  const overlap = charOverlapRatio(result.transcript, sendable);
  const preservesUserIntent = preservesIntent(result);
  const notJustParaphrase = overlap < 0.62;
  const notTooGeneric = !genericPhrases.some((phrase) => `${sendable}\n${result.voiceReply.text}\n${result.deliveryPlan.strategy}`.includes(phrase));
  const relationshipAware = Boolean(result.understanding.targetPerson && result.understanding.relationshipType);
  const sendableInWechat = sendable.length >= 20 && sendable.length <= 1200 && !/Markdown|JSON|```/.test(sendable);
  const shouldRegenerate = !preservesUserIntent || !notJustParaphrase || !notTooGeneric || !relationshipAware || !sendableInWechat;

  return {
    preservesUserIntent,
    notJustParaphrase,
    notTooGeneric,
    relationshipAware,
    sendableInWechat,
    shouldRegenerate,
  };
}

function preservesIntent(result: Omit<MelogVoiceAgentResult, "quality">) {
  if (result.understanding.intent === "confess_affection") {
    return /喜欢|心意|坦诚|感激|感谢/.test(result.sendable.text);
  }

  if (result.understanding.intent === "academic_exit") {
    return /读博|继续读|科研|论文|职业方向|状态/.test(result.sendable.text) && /约|聊|沟通/.test(result.sendable.text);
  }

  if (result.understanding.intent === "paper_review_help") {
    return /论文|拒稿|评审|修改|原因|毕业/.test(result.sendable.text) && /帮|看|复盘|约|聊/.test(result.sendable.text);
  }

  if (result.understanding.intent === "decline") {
    return /没办法|不方便|不能|拒绝|答应/.test(result.sendable.text);
  }

  return true;
}

function charOverlapRatio(source: string, target: string) {
  const sourceChars = new Set(normalizeForOverlap(source));
  const targetChars = normalizeForOverlap(target);

  if (sourceChars.size === 0 || targetChars.length === 0) {
    return 0;
  }

  const overlapping = targetChars.filter((char) => sourceChars.has(char)).length;
  return overlapping / targetChars.length;
}

function normalizeForOverlap(text: string) {
  return text
    .replace(/[，。！？；：、,.!?;:\s]/g, "")
    .split("")
    .filter((char) => !/的|了|我|你|他|她|它|和|也|在|是|就|都|不|想|说|一|这|那/.test(char));
}
