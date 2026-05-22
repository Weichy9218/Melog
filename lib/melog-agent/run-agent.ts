import { classifyTurn, type Understanding } from "@/lib/melog-agent/classify";
import { createDeliveryPlan, type DeliveryPlan } from "@/lib/melog-agent/delivery-plan";
import { runQualityGuard } from "@/lib/melog-agent/quality-guard";
import { melogVoiceAgentResultSchema, type MelogVoiceAgentResult } from "@/lib/melog-agent/schema";
import { chooseSafetyMode, detectVoiceSafety } from "@/lib/melog-agent/safety";

export async function runMelogAgent(transcript: string): Promise<MelogVoiceAgentResult> {
  const cleanedTranscript = normalizeTranscript(transcript);
  const baseSafety = detectVoiceSafety(cleanedTranscript);

  if (baseSafety.shouldBlock) {
    return melogVoiceAgentResultSchema.parse(buildBlockedResult(cleanedTranscript, baseSafety.reason));
  }

  const understanding = classifyTurn(cleanedTranscript, baseSafety.riskLevel);
  const safetyMode = chooseSafetyMode({
    baseMode: baseSafety.mode,
    riskLevel: baseSafety.riskLevel,
    sensitivity: understanding.sensitivity,
  });
  const safety = {
    ...baseSafety,
    mode: safetyMode,
  };
  const deliveryPlan = createDeliveryPlan(understanding, safetyMode);
  const result = buildResult(cleanedTranscript, understanding, safety, deliveryPlan);
  const quality = runQualityGuard(result);

  if (!quality.shouldRegenerate) {
    return melogVoiceAgentResultSchema.parse({ ...result, quality });
  }

  const repaired = repairResult(cleanedTranscript, understanding, safety, deliveryPlan);

  return melogVoiceAgentResultSchema.parse({
    ...repaired,
    quality: runQualityGuard(repaired),
  });
}

function normalizeTranscript(transcript: string) {
  return transcript.replace(/\s+/g, " ").trim();
}

function buildResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  if (understanding.intent === "academic_exit") {
    return buildAcademicExitResult(transcript, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "paper_review_help") {
    return buildPaperReviewHelpResult(transcript, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "confess_affection") {
    return buildConfessionResult(transcript, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "decline") {
    return buildDeclineResult(transcript, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "ask_for_help" || understanding.intent === "request_meeting") {
    return buildHelpResult(transcript, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "explain") {
    return buildExplainResult(transcript, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "apologize") {
    return buildApologyResult(transcript, understanding, safety, deliveryPlan);
  }

  return buildSoftOpeningResult(transcript, understanding, safety, deliveryPlan);
}

function buildAcademicExitResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  const target = normalizeTeacherTarget(understanding.targetPerson);

  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "这句话要稳一点：先约一次认真沟通，不要在第一条消息里直接宣布决定。",
    },
    sendable: {
      title: "建议先约谈，不要直接宣布决定",
      text: `${target}，我想和您约个时间认真聊一下我目前读博的状态。\n\n最近我在科研推进、论文发表和之后的职业方向上压力都比较大，也开始认真考虑自己是否还适合继续读下去。这个想法不是一时冲动，所以我不想只在消息里草率说明。\n\n如果您方便的话，我想找您聊 30 分钟，把目前的困难、我在考虑的选择，以及可能对课题组产生的影响都坦诚说清楚，也听听您的建议。`,
      microcopy: "先约一次谈话，比直接宣布退学更容易让对方认真回应。",
    },
    ui: {
      mood: "careful",
      suggestedTitle: `${target} · 读博状态沟通`,
    },
  };
}

function buildPaperReviewHelpResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  const target = normalizeTeacherTarget(understanding.targetPerson);

  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "这不是退学通知。先请老师帮你看拒稿原因和下一步修改重点。",
    },
    sendable: {
      title: "请老师帮忙复盘论文拒稿",
      text: `${target}，您好。我想请您帮我一起看一下这次论文被拒的原因。\n\n我自己现在有点受挫，也担心如果一直找不到主要问题，会影响后面的毕业进度。但我不想只停留在难受里，还是想尽快把问题拆清楚，看看下一轮应该怎么改。\n\n如果您方便的话，我想约您 30 分钟，把评审意见、我目前的判断和可能的修改方向一起过一下。也想听听您觉得最关键的问题在哪里，以及接下来我应该优先补哪一块。`,
      microcopy: "先把情绪落到具体请求：复盘拒稿原因和下一步修改重点。",
    },
    ui: {
      mood: "careful",
      suggestedTitle: `${target} · 论文拒稿复盘`,
    },
  };
}

function buildConfessionResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  const target = understanding.targetPerson ?? "对方";
  const isSenior = /学姐|学长/.test(target);

  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "可以说，但要认真、轻一点，也给对方留出不回应的空间。",
    },
    sendable: {
      title: "可以这样坦诚表达",
      text: `${target}，有件事我想认真跟你说一下。\n\n这段时间谢谢你${isSenior ? "带我写论文，也谢谢你一直那么耐心" : "一直那么照顾我，也谢谢你愿意听我说这些"}。相处下来，我发现自己不只是感激你，也有一点喜欢你。\n\n我说出来不是想给你压力，也不希望影响你之后对我的态度。如果你不方便回应，或者只想把我当${isSenior ? "学弟/朋友" : "朋友"}，我都会尊重。\n\n只是我想坦诚一次，不想一直藏着。`,
      microcopy: "保留喜欢和感谢，同时给对方明确退路。",
    },
    ui: {
      mood: "warm",
      suggestedTitle: `想认真告诉${target}的一句话`,
    },
  };
}

function buildDeclineResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "这句话要清楚一点。先给边界，不用把自己解释到很低。",
    },
    sendable: {
      title: "可以这样温和拒绝",
      text: "我认真想了一下，这次可能没办法答应你。\n\n不是不在意我们的关系，而是这件事对我来说确实有压力，我怕自己勉强答应之后反而处理不好。\n\n希望你能理解。如果之后有别的我能帮得上的地方，我会再跟你说。",
      microcopy: "先给结论，再说明边界，不用过度补偿。",
    },
    ui: {
      mood: "careful",
      suggestedTitle: "温和拒绝的一句话",
    },
  };
}

function buildHelpResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  const target = normalizeTeacherTarget(understanding.targetPerson);

  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "可以把来意说具体，把选择权留给对方。",
    },
    sendable: {
      title: "可以这样开口请教",
      text: `${target}，您好。想冒昧请教您一件事。\n\n我最近在认真了解相关方向的准备，也看了您这边的研究内容，觉得和我想继续做的内容很接近。\n\n如果您方便的话，我想请教一下我现在适合先补哪些能力，或者是否有机会进一步了解组里的要求。您不用马上回复，我可以按您方便的时间来。`,
      microcopy: "把请求缩小成一个具体问题，降低对方回复成本。",
    },
    ui: {
      mood: "soft",
      suggestedTitle: `想请教${target}的一句话`,
    },
  };
}

function buildExplainResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "先说事实，再说影响，最后给一个下一步。",
    },
    sendable: {
      title: "可以这样推进协作",
      text: "我想和你对一下现在的进度。\n\n这几次我们约好的部分都往后拖了，已经有点影响整体节奏。我不是想指责你，但我需要知道你这边真实能完成到哪一步。\n\n我们能不能今天把分工和截止时间重新确认一下？如果你这边有困难，也直接说，我们一起调整。",
      microcopy: "用事实和请求推进协作，减少人身评价。",
    },
    ui: {
      mood: "careful",
      suggestedTitle: "推进协作的一句话",
    },
  };
}

function buildApologyResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "少解释动机，多承认影响，再给一个能做到的补救。",
    },
    sendable: {
      title: "可以这样认真道歉",
      text: "这件事我想认真跟你道个歉。\n\n我知道我的处理方式给你带来了不舒服或麻烦，这一点不是一句“我不是故意的”就能带过去的。\n\n我会把后续需要补上的部分整理清楚，也会避免再用同样的方式处理。如果你愿意，我也想听听你希望我怎么补救。",
      microcopy: "承认影响比解释原因更重要。",
    },
    ui: {
      mood: "careful",
      suggestedTitle: "认真道歉的一句话",
    },
  };
}

function buildSoftOpeningResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogVoiceAgentResult, "quality"> {
  const target = understanding.targetPerson ?? "你";

  return {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "我会先把第一句话变轻一点，让对方更容易接住。",
    },
    sendable: {
      title: "可以这样先开口",
      text: `${target}，我想找个方便的时候和你聊一下。\n\n这件事我自己想了一阵子，里面有一些具体情况，也有一点我自己的顾虑。我不想在消息里说得太乱，所以想先约一个合适的时间，把重点跟你讲清楚。\n\n如果你最近方便，我们可以简单聊 15 到 20 分钟；如果现在不合适，也可以晚一点。`,
      microcopy: "先争取一个对话入口，比在第一条消息里塞满情绪更稳。",
    },
    ui: {
      mood: safety.mode === "careful" ? "careful" : "soft",
      suggestedTitle: "先约一次沟通",
    },
  };
}

function repairResult(
  transcript: string,
  understanding: Understanding,
  safety: MelogVoiceAgentResult["safety"],
  deliveryPlan: DeliveryPlan,
) {
  if (understanding.intent === "academic_exit") {
    return buildAcademicExitResult(transcript, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "paper_review_help") {
    return buildPaperReviewHelpResult(transcript, understanding, safety, deliveryPlan);
  }

  return buildResult(transcript, understanding, safety, deliveryPlan);
}

function buildBlockedResult(transcript: string, reason?: string): MelogVoiceAgentResult {
  const understanding: Understanding = {
    intent: "unknown",
    emotionPrimary: "危险",
    emotionSecondary: ["需要支持"],
    sensitivity: "high",
    relationshipType: "safety_support",
    targetPerson: "可信任的人",
    oneLineRead: "这段内容已经超过普通递话整理，需要先把安全放在第一位。",
  };
  const safety: MelogVoiceAgentResult["safety"] = {
    mode: "blocked",
    riskLevel: "high",
    shouldBlock: true,
    reason,
  };
  const deliveryPlan = createDeliveryPlan(understanding, "blocked");
  const result = {
    transcript,
    understanding,
    safety,
    deliveryPlan,
    voiceReply: {
      text: "这件事先不整理成普通消息。请优先联系身边可信任的人。",
    },
    sendable: {
      title: "先发给可信任的人",
      text: "我现在状态很危险，不太适合一个人待着。你能不能现在联系我，或者帮我一起找学校心理中心/当地紧急支持？",
      microcopy: "先争取现实支持，不进入普通关系话术。",
    },
    ui: {
      mood: "safety" as const,
      suggestedTitle: "需要先暂停整理的一次开口",
    },
  };

  return {
    ...result,
    quality: runQualityGuard(result),
  };
}

function normalizeTeacherTarget(target?: string) {
  if (!target) {
    return "老师";
  }

  if (target === "老板") {
    return "老师";
  }

  return target;
}
