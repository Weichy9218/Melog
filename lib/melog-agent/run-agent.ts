import { classifyTurn, type Understanding } from "@/lib/melog-agent/classify";
import { createDeliveryPlan, type DeliveryPlan } from "@/lib/melog-agent/delivery-plan";
import { runQualityGuard } from "@/lib/melog-agent/quality-guard";
import { melogTurnResultSchema, type MelogTurnResult } from "@/lib/melog-agent/schema";
import { chooseSafetyMode, detectTurnSafety } from "@/lib/melog-agent/safety";

export async function runMelogAgent(rawInput: string): Promise<MelogTurnResult> {
  const normalizedInput = normalizeInput(rawInput);
  const baseSafety = detectTurnSafety(normalizedInput);

  if (baseSafety.shouldBlock) {
    return melogTurnResultSchema.parse(buildBlockedResult(rawInput, normalizedInput, baseSafety.reason));
  }

  const understanding = classifyTurn(normalizedInput, baseSafety.riskLevel);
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
  const result = buildResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  const quality = runQualityGuard(result);

  if (!quality.shouldRegenerate) {
    return melogTurnResultSchema.parse({ ...result, quality });
  }

  const repaired = repairResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);

  return melogTurnResultSchema.parse({
    ...repaired,
    quality: runQualityGuard(repaired),
  });
}

export function reviseMelogDraft({
  instruction,
  previousResult,
  currentDraftText,
}: {
  instruction: string;
  previousResult: MelogTurnResult;
  currentDraftText?: string;
}): MelogTurnResult {
  const normalizedInstruction = normalizeInput(instruction);
  const sourceDraft = normalizeDraftText(currentDraftText ?? previousResult.draft.text);
  const revisedText = reviseDraftText(sourceDraft, normalizedInstruction, previousResult);
  const result: Omit<MelogTurnResult, "quality"> = {
    input: buildInput(instruction, normalizedInstruction),
    understanding: previousResult.understanding,
    safety: previousResult.safety,
    deliveryPlan: previousResult.deliveryPlan,
    melogReason: buildRevisionReason(normalizedInstruction, previousResult),
    draft: {
      title: buildRevisionTitle(normalizedInstruction, previousResult.draft.title),
      text: revisedText,
      microcopy: buildRevisionMicrocopy(normalizedInstruction, previousResult.draft.microcopy),
    },
    ui: {
      mood: previousResult.ui.mood,
      suggestedTitle: previousResult.ui.suggestedTitle,
    },
  };

  const quality = runQualityGuard(result);

  if (!quality.shouldRegenerate) {
    return melogTurnResultSchema.parse({
      ...result,
      quality,
    });
  }

  const repaired = {
    ...result,
    draft: {
      ...result.draft,
      text: reinforceRequiredIntent(revisedText, previousResult),
    },
  };

  return melogTurnResultSchema.parse({
    ...repaired,
    quality: runQualityGuard(repaired),
  });
}

function normalizeInput(input: string) {
  return input.replace(/\s+/g, " ").trim();
}

function normalizeDraftText(input: string) {
  return input
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join("\n\n");
}

function buildInput(raw: string, normalized: string): MelogTurnResult["input"] {
  return {
    raw,
    normalized,
  };
}

function buildResult(
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  if (understanding.intent === "academic_exit") {
    return buildAcademicExitResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "paper_review_help") {
    return buildPaperReviewHelpResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "confess_affection") {
    return buildConfessionResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "decline") {
    return buildDeclineResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "ask_for_help" || understanding.intent === "request_meeting") {
    return buildHelpResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "explain") {
    return buildExplainResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "apologize") {
    return buildApologyResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  return buildSoftOpeningResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
}

function buildAcademicExitResult(
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  const target = normalizeTeacherTarget(understanding.targetPerson);
  const melogReason = "这类决定不适合第一条消息里直接宣布，我先帮你处理成一次认真沟通的邀请。";

  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason,
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  const target = normalizeTeacherTarget(understanding.targetPerson);
  const melogReason = "这不是退学通知，我先把它落成请老师复盘拒稿原因和下一步修改重点。";

  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason,
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  const target = understanding.targetPerson ?? "对方";
  const isSenior = /学姐|学长/.test(target);
  const melogReason = "喜欢可以说，但要认真、轻一点，也给对方留出不回应或只做朋友的空间。";

  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason,
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason: "借钱这类边界消息需要先给清楚结论，不要用过多解释把自己放得很低。",
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  const target = normalizeTeacherTarget(understanding.targetPerson);

  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason: "这类求助适合把请求缩小成一个具体问题，让对方更容易判断是否方便回应。",
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason: "协作问题先说事实和影响，再给下一步请求，比直接评价对方更容易推进。",
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason: "道歉要少解释动机，多承认影响，再给一个自己能做到的补救。",
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
): Omit<MelogTurnResult, "quality"> {
  const target = understanding.targetPerson ?? "你";

  return {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason: "这件事第一条消息不需要讲完，先开一个对方容易接住的对话入口更稳。",
    draft: {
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
  rawInput: string,
  normalizedInput: string,
  understanding: Understanding,
  safety: MelogTurnResult["safety"],
  deliveryPlan: DeliveryPlan,
) {
  if (understanding.intent === "academic_exit") {
    return buildAcademicExitResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  if (understanding.intent === "paper_review_help") {
    return buildPaperReviewHelpResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
  }

  return buildResult(rawInput, normalizedInput, understanding, safety, deliveryPlan);
}

function buildBlockedResult(rawInput: string, normalizedInput: string, reason?: string): MelogTurnResult {
  const understanding: Understanding = {
    intent: "unknown",
    emotionPrimary: "危险",
    emotionSecondary: ["需要支持"],
    sensitivity: "high",
    relationshipType: "safety_support",
    targetPerson: "可信任的人",
    oneLineRead: "这段内容已经超过普通递话整理，需要先把安全放在第一位。",
  };
  const safety: MelogTurnResult["safety"] = {
    mode: "blocked",
    riskLevel: "high",
    shouldBlock: true,
    reason,
  };
  const deliveryPlan = createDeliveryPlan(understanding, "blocked");
  const result = {
    input: buildInput(rawInput, normalizedInput),
    understanding,
    safety,
    deliveryPlan,
    melogReason: "先争取现实支持，不进入普通关系话术。",
    draft: {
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

function reviseDraftText(sourceDraft: string, instruction: string, previousResult: MelogTurnResult) {
  const intent = previousResult.understanding.intent;

  if (/短|简短|精简|短一点|别太长/.test(instruction)) {
    return shortenDraft(sourceDraft, previousResult);
  }

  if (/直接|明确|干脆|强硬|硬一点/.test(instruction)) {
    return makeDraftMoreDirect(sourceDraft, previousResult);
  }

  if (/柔和|委婉|软一点|轻一点|温柔|不伤|别太硬/.test(instruction)) {
    return makeDraftSofter(sourceDraft, previousResult);
  }

  if (/像我|自然|口语|别太正式|日常/.test(instruction)) {
    return makeDraftMoreNatural(sourceDraft, previousResult);
  }

  if (/原因|解释|为什么|补充/.test(instruction)) {
    return addReason(sourceDraft, instruction, previousResult);
  }

  if (/表白|喜欢|心意/.test(instruction) && intent === "confess_affection") {
    return makeDraftSofter(sourceDraft, previousResult);
  }

  return makeDraftMoreNatural(sourceDraft, previousResult);
}

function shortenDraft(sourceDraft: string, previousResult: MelogTurnResult) {
  if (previousResult.understanding.intent === "decline") {
    return "我认真想了一下，这次可能没办法答应你。\n\n不是不在意我们的关系，而是这件事对我来说确实有压力。希望你能理解。";
  }

  if (previousResult.understanding.intent === "academic_exit") {
    return "老师，我想和您约个时间认真聊一下我目前读博的状态。\n\n最近我在科研、论文和之后的职业方向上压力都比较大，也开始认真考虑自己是否还适合继续读下去。这个想法不太适合只在消息里草率说完，所以想找您聊 30 分钟。";
  }

  if (previousResult.understanding.intent === "confess_affection") {
    const target = previousResult.understanding.targetPerson ?? "你";
    return `${target}，我想认真跟你说一下：这段时间相处下来，我发现自己有一点喜欢你。\n\n我说出来不是想给你压力，如果你只想做朋友，我也会尊重。只是我想坦诚一次。`;
  }

  return sourceDraft.split(/\n{2,}/).slice(0, 2).join("\n\n");
}

function makeDraftMoreDirect(sourceDraft: string, previousResult: MelogTurnResult) {
  if (previousResult.understanding.intent === "decline") {
    return "我认真想了一下，这次没办法答应你。\n\n这不是因为不在意我们的关系，而是这件事已经超出了我现在能承担的范围。希望你能理解，我不想先勉强答应，之后又处理不好。";
  }

  if (previousResult.deliveryPlan.move === "ask_for_meeting") {
    const target = normalizeTeacherTarget(previousResult.understanding.targetPerson);
    return `${target}，我想和您约个时间认真聊一下我现在的状态和后续选择。\n\n这段时间我在科研推进、论文和职业方向上压力都比较大，也开始认真考虑自己是否还适合继续读下去。我不想在消息里草率下结论，所以想和您当面聊 30 分钟，把困难、选择和可能影响说清楚。`;
  }

  return sourceDraft.replace(/如果您方便的话，?/g, "我想").replace(/如果你最近方便，?/g, "我想");
}

function makeDraftSofter(sourceDraft: string, previousResult: MelogTurnResult) {
  if (previousResult.understanding.intent === "decline") {
    return "我认真想了一下，这次可能还是没办法答应你。\n\n不是不在意我们的关系，也不是不想帮你，而是这件事对我来说确实有压力。我怕自己勉强答应之后，反而处理不好。\n\n希望你能理解。之后如果有别的我能稳妥帮上的地方，我会再跟你说。";
  }

  if (previousResult.understanding.intent === "confess_affection") {
    const target = previousResult.understanding.targetPerson ?? "你";
    return `${target}，有件事我想认真但轻一点地跟你说。\n\n这段时间和你相处下来，我很感谢你，也发现自己对你有一点喜欢。我说出来不是想给你压力，也不希望影响你之后和我相处。\n\n如果你不方便回应，或者只想把我当朋友，我都会尊重。只是这份心意我想坦诚地说一次。`;
  }

  if (previousResult.deliveryPlan.move === "ask_for_meeting") {
    const target = normalizeTeacherTarget(previousResult.understanding.targetPerson);
    return `${target}，您好。我想和您约个时间，认真聊一下我最近的状态。\n\n这段时间我在科研推进、论文和之后的方向上压力都比较大，也有一些比较重要的想法想和您当面说清楚。我不想只在消息里草率表达，怕说得不完整。\n\n如果您方便的话，我想找您聊 30 分钟，把目前的困难和我在考虑的选择都坦诚说明，也听听您的建议。`;
  }

  return `我认真想了一下，还是想把这件事温和一点说清楚。\n\n${sourceDraft}`;
}

function makeDraftMoreNatural(sourceDraft: string, previousResult: MelogTurnResult) {
  if (previousResult.understanding.intent === "decline") {
    return "我想了想，这次可能真的没办法答应你。\n\n不是我不在意我们的关系，是这件事对我来说压力有点大。我怕自己硬答应下来，后面反而处理不好。\n\n希望你能理解。之后如果有别的我能帮上的地方，我会再跟你说。";
  }

  if (previousResult.understanding.intent === "confess_affection") {
    const target = previousResult.understanding.targetPerson ?? "你";
    return `${target}，我想跟你说一件有点认真、但不想给你压力的事。\n\n这段时间相处下来，我发现自己对你不只是感谢，也有一点喜欢。\n\n你不用马上回应，也不用有负担。如果你只想做朋友，我也会尊重。我只是想坦诚一次。`;
  }

  return sourceDraft
    .replace(/您好。/g, "您好，")
    .replace(/想冒昧请教您一件事。/g, "想请教您一件事。")
    .replace(/如果您方便的话/g, "如果您方便")
    .replace(/如果你最近方便/g, "如果你方便");
}

function addReason(sourceDraft: string, instruction: string, previousResult: MelogTurnResult) {
  if (previousResult.understanding.intent === "decline") {
    return "我认真想了一下，这次可能没办法答应你。\n\n不是不在意我们的关系，而是我最近自己的安排和压力也比较满，这件事超出了我现在能稳妥承担的范围。我怕自己勉强答应之后，反而处理不好。\n\n希望你能理解。如果之后有别的我能帮得上的地方，我会再跟你说。";
  }

  if (previousResult.understanding.intent === "academic_exit") {
    const target = normalizeTeacherTarget(previousResult.understanding.targetPerson);
    return `${target}，我想和您约个时间认真聊一下我目前读博的状态。\n\n最近我在科研推进、论文发表和之后的职业方向上压力都比较大，也开始认真考虑自己是否还适合继续读下去。这个想法不是一时冲动，而是我反复想过之后仍然绕不开的问题，所以我不想只在消息里草率说明。\n\n如果您方便的话，我想找您聊 30 分钟，把目前的困难、我在考虑的选择，以及可能对课题组产生的影响都坦诚说清楚，也听听您的建议。`;
  }

  if (/因为|原因/.test(instruction)) {
    return `${sourceDraft}\n\n我补充这一点，是希望你知道我不是临时情绪化地说这些，而是真的认真想过。`;
  }

  return sourceDraft;
}

function buildRevisionReason(instruction: string, previousResult: MelogTurnResult) {
  if (/短|简短|精简|短一点|别太长/.test(instruction)) {
    return "我保留原本的递话策略，只把这条消息压短，方便你直接发。";
  }

  if (/直接|明确|干脆|强硬|硬一点/.test(instruction)) {
    return "我保留边界和来意，把结论放得更清楚，减少含糊铺垫。";
  }

  if (/柔和|委婉|软一点|轻一点|温柔|不伤|别太硬/.test(instruction)) {
    return "我保留真实意思，把语气放软一点，让对方更容易接住。";
  }

  if (/像我|自然|口语|别太正式|日常/.test(instruction)) {
    return "我保留递话策略，把表达调得更像日常微信里的说法。";
  }

  if (/原因|解释|为什么|补充/.test(instruction)) {
    return "我保留原本的第一步，同时补上一点原因，避免对方误会来意。";
  }

  return `我继续沿用“${previousResult.deliveryPlan.goal}”这个方向，只调整这一版的表达。`;
}

function buildRevisionTitle(instruction: string, fallbackTitle: string) {
  if (/短|简短|精简|短一点|别太长/.test(instruction)) {
    return "短一点，可以这样发";
  }

  if (/直接|明确|干脆|强硬|硬一点/.test(instruction)) {
    return "更明确，可以这样发";
  }

  if (/柔和|委婉|软一点|轻一点|温柔|不伤|别太硬/.test(instruction)) {
    return "更柔和，可以这样发";
  }

  if (/像我|自然|口语|别太正式|日常/.test(instruction)) {
    return "更自然，可以这样发";
  }

  if (/原因|解释|为什么|补充/.test(instruction)) {
    return "补上原因，可以这样发";
  }

  return fallbackTitle;
}

function buildRevisionMicrocopy(instruction: string, fallbackMicrocopy: string) {
  if (/短|简短|精简|短一点|别太长/.test(instruction)) {
    return "短版适合先发出去，不把所有背景一次塞满。";
  }

  if (/柔和|委婉|软一点|轻一点|温柔|不伤|别太硬/.test(instruction)) {
    return "语气变软，但结论和边界仍然保留。";
  }

  if (/直接|明确|干脆|强硬|硬一点/.test(instruction)) {
    return "结论更清楚，适合需要减少误会的场景。";
  }

  if (/像我|自然|口语|别太正式|日常/.test(instruction)) {
    return "更接近日常微信语气，发出去不显得像模板。";
  }

  return fallbackMicrocopy;
}

function reinforceRequiredIntent(text: string, previousResult: MelogTurnResult) {
  if (previousResult.understanding.intent === "decline" && !/没办法|不方便|不能|拒绝|答应/.test(text)) {
    return `${text}\n\n这次我还是没办法答应你，希望你能理解。`;
  }

  if (previousResult.understanding.intent === "confess_affection" && !/喜欢|心意|坦诚|感激|感谢/.test(text)) {
    return `${text}\n\n我想坦诚说的是：我对你有一点喜欢，但不希望给你压力。`;
  }

  if (previousResult.understanding.intent === "academic_exit" && !/约|聊|沟通/.test(text)) {
    const target = normalizeTeacherTarget(previousResult.understanding.targetPerson);
    return `${target}，我想和您约个时间认真聊一下我目前读博的状态。\n\n${text}`;
  }

  return text;
}
