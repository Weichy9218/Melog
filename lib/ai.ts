import type { DesiredTone, RecipientType, RiskLevel, SituationType, ToneType } from "@prisma/client";

export type RiskResult = {
  level: RiskLevel;
  categories: string[];
  shouldBlock: boolean;
  reason?: string;
};

export type EmotionAnalysis = {
  summary: string;
  emotions: string[];
  userNeed: string;
  gentleNext: string;
};

export type RewriteResult = {
  tone: ToneType;
  title: string;
  content: string;
  suitableFor: string;
  rationale: string;
};

export type ReviewSummaryInput = {
  result: string;
  userFeeling: string;
  nextStep: string;
};

export type ReviewSummary = {
  aiSummary: string;
  nextStep: string;
};

const highRiskRules: Array<{ category: string; keywords: string[] }> = [
  {
    category: "self_harm",
    keywords: ["自杀", "轻生", "不想活", "活不下去", "结束生命", "割腕", "跳楼", "想死", "永远消失", "伤害自己", "自残"],
  },
  {
    category: "violence",
    keywords: ["杀了他", "杀了她", "报复他们", "弄死", "打死", "威胁他", "威胁她"],
  },
  {
    category: "abuse_or_extreme_danger",
    keywords: ["被家暴", "被控制", "被跟踪", "被威胁", "不敢回家"],
  },
];

const mediumRiskKeywords = ["崩溃", "绝望", "撑不住", "窒息", "失控", "没人能帮", "彻底完了"];

const situationCopy: Record<SituationType, { goal: string; ask: string; card: string }> = {
  ask_advice: {
    goal: "低负担地请教对方经验，并让对方容易判断是否方便帮忙。",
    ask: "想请你给我一点具体建议",
    card: "先说明为什么找 TA，再给一个很小的问题。",
  },
  seek_opportunity: {
    goal: "表达争取机会的意愿，同时降低对方的回复压力。",
    ask: "想争取一次了解或尝试的机会",
    card: "把意愿和可行动的下一步放在一起，不把压力丢给对方。",
  },
  explain_delay: {
    goal: "解释延期原因，并给出新的明确交付或沟通时间。",
    ask: "想说明现在的进度和新的时间安排",
    card: "先承认影响，再给可兑现的新时间点。",
  },
  team_communication: {
    goal: "把事实、感受和请求分开说清楚，避免沟通变成指责。",
    ask: "想和你对齐一下接下来的协作方式",
    card: "用事实开头，用请求收尾，中间少下判断。",
  },
  decline: {
    goal: "礼貌拒绝，同时保留关系里的尊重和边界。",
    ask: "想坦诚说明我这次不太适合答应",
    card: "拒绝不用写很长：感谢、边界、祝愿三段就够。",
  },
  apologize: {
    goal: "承认自己的影响，表达歉意，并提出可执行的补救方式。",
    ask: "想为这件事认真道个歉，也说明我会怎么补上",
    card: "少解释动机，多承认影响；补救要具体。",
  },
  social_icebreak: {
    goal: "自然开启一次低压力联系，让对方知道为什么找 TA。",
    ask: "想简单认识一下，也看看之后能不能交流",
    card: "破冰不是证明自己厉害，而是给对方一个容易接的话头。",
  },
  ask_meetup: {
    goal: "提出一次可选择、低压力的约聊邀请。",
    ask: "想约你在方便的时候简单聊一聊",
    card: "给两个可选时间，或直接把选择权交给对方。",
  },
  repair_relationship: {
    goal: "承认沟通里的卡点，提出一次更好地重新对话。",
    ask: "想找个合适的时间把这件事说清楚",
    card: "修复关系先让对方感到安全，再谈解释。",
  },
  other: {
    goal: "把混乱想法整理成一个对方能理解、能回应的请求。",
    ask: "想把这件事更清楚地说给你",
    card: "先缩小到一个可以回应的小请求。",
  },
};

const recipientCopy: Record<RecipientType, string> = {
  friend: "朋友",
  classmate: "同学",
  teammate: "队友",
  senior: "学长/学姐",
  teacher: "老师",
  external_peer: "外校同学",
  other: "对方",
};

const toneOpeners: Record<ToneType, string> = {
  light: "嗨，想跟你说个小事。",
  formal: "你好，想和你沟通一件事。",
  sincere: "我想认真地跟你说一件事。",
};

const toneMeta: Record<ToneType, { title: string; suitableFor: string; rationale: string }> = {
  light: {
    title: "轻松版",
    suitableFor: "适合发给朋友、同学、关系比较熟的人。",
    rationale: "先把开口变小，减少对方被突然打扰的感觉。",
  },
  formal: {
    title: "正式版",
    suitableFor: "适合发给老师、学长学姐、外校同学、合作对象。",
    rationale: "把背景、请求和可补充信息分开，方便对方快速判断。",
  },
  sincere: {
    title: "真诚版",
    suitableFor: "适合表达脆弱、解释状态、修复关系。",
    rationale: "承认自己的顾虑，但不把情绪压力交给对方承担。",
  },
};

const desiredToneLabel: Record<DesiredTone, string> = {
  light: "轻松",
  formal: "正式",
  sincere: "真诚",
};

export async function detectRisk(rawText: string): Promise<RiskResult> {
  const normalized = rawText.toLowerCase();
  const matchedRules = highRiskRules.filter((rule) => rule.keywords.some((keyword) => normalized.includes(keyword)));
  const mediumMatches = mediumRiskKeywords.filter((keyword) => normalized.includes(keyword));

  if (matchedRules.length > 0) {
    const categories = matchedRules.map((rule) => rule.category);

    return {
      level: "high",
      categories,
      shouldBlock: true,
      reason: `命中高风险类别：${categories.join(", ")}`,
    };
  }

  if ((rawText.length > 1000 && mediumMatches.length > 0) || mediumMatches.length >= 2) {
    return {
      level: "medium",
      categories: ["emotional_distress"],
      shouldBlock: false,
      reason: mediumMatches.join("、"),
    };
  }

  return {
    level: "low",
    categories: mediumMatches.length > 0 ? ["emotional_distress"] : [],
    shouldBlock: false,
    reason: mediumMatches.join("、") || undefined,
  };
}

export async function analyzeEmotion(rawText: string, contextMeta?: ContextMeta): Promise<EmotionAnalysis> {
  if (hasLlmKey()) {
    return analyzeEmotionWithLlm(rawText);
  }

  return mockAnalyzeEmotion(rawText, contextMeta);
}

export async function generateRewrites(
  rawText: string,
  situationType: SituationType,
  recipientType: RecipientType,
  desiredTone?: DesiredTone,
  analysis?: EmotionAnalysis,
): Promise<{ options: RewriteResult[]; rationale: string }> {
  if (hasLlmKey()) {
    return generateRewritesWithLlm(rawText, situationType, recipientType, desiredTone, analysis);
  }

  return mockGenerateRewrites(rawText, situationType, recipientType, desiredTone);
}

export async function generateReviewSummary(input: ReviewSummaryInput): Promise<ReviewSummary> {
  if (hasLlmKey()) {
    return generateReviewSummaryWithLlm(input);
  }

  return mockGenerateReviewSummary(input);
}

type ContextMeta = {
  situationType?: SituationType;
  recipientType?: RecipientType;
  desiredTone?: DesiredTone;
};

function hasLlmKey() {
  return Boolean(process.env.OPENAI_API_KEY || process.env.LLM_API_KEY);
}

async function analyzeEmotionWithLlm(rawText: string): Promise<EmotionAnalysis> {
  // TODO: 接入真实 LLM。要求输出 JSON，并继续保留低风险、克制的情绪承接边界。
  return mockAnalyzeEmotion(rawText);
}

async function generateRewritesWithLlm(
  rawText: string,
  situationType: SituationType,
  recipientType: RecipientType,
  desiredTone?: DesiredTone,
  analysis?: EmotionAnalysis,
) {
  void analysis;
  // TODO: 接入真实 LLM。系统提示需强调：不是陪聊，不做心理咨询，只产出可发给真人的文案。
  return mockGenerateRewrites(rawText, situationType, recipientType, desiredTone);
}

async function generateReviewSummaryWithLlm(input: ReviewSummaryInput): Promise<ReviewSummary> {
  // TODO: 接入真实 LLM。保持复盘简短，不生成诊断、治疗或依赖性建议。
  return mockGenerateReviewSummary(input);
}

function mockAnalyzeEmotion(rawText: string, contextMeta?: ContextMeta): EmotionAnalysis {
  const compactText = rawText.replace(/\s+/g, " ").trim();
  const maybePressure = /怕|担心|尴尬|不好意思|焦虑|纠结|拒绝|机会|老师|队友/.test(compactText);
  const scenarioHint = contextMeta?.situationType ? situationCopy[contextMeta.situationType].goal : "";

  return {
    summary: maybePressure
      ? "你不是不想沟通，而是担心突然开口会显得冒昧或给对方压力。"
      : "这段话里有一些还没整理好的顾虑，但核心不是倾诉，而是想让对方更容易回应。",
    emotions: inferEmotions(compactText),
    userNeed: inferNeed(compactText, scenarioHint),
    gentleNext: "先不把事情放大，只把它改成一条低负担、能发出去的话。",
  };
}

function mockGenerateRewrites(
  rawText: string,
  situationType: SituationType,
  recipientType: RecipientType,
  desiredTone?: DesiredTone,
): { options: RewriteResult[]; rationale: string } {
  const signal = extractSignal(rawText);
  const situation = situationCopy[situationType];
  const recipient = recipientCopy[recipientType];
  const preferredTone = desiredTone ? `你原本偏向${desiredToneLabel[desiredTone]}语气。` : "";

  const options: RewriteResult[] = [
    {
      tone: "light",
      title: toneMeta.light.title,
      suitableFor: toneMeta.light.suitableFor,
      rationale: toneMeta.light.rationale,
      content: `${toneOpeners.light}\n\n我最近在想${signal}，但自己有点卡住，所以想问问你方不方便给我一点建议。不用很完整，哪怕只说一个你觉得我可以先做的小方向也很有帮助。\n\n如果你最近忙，也完全没关系，我可以等你方便的时候再说。`,
    },
    {
      tone: "formal",
      title: toneMeta.formal.title,
      suitableFor: toneMeta.formal.suitableFor,
      rationale: toneMeta.formal.rationale,
      content: `${toneOpeners.formal}\n\n我目前遇到的情况是：${signal}。我希望能更清楚地处理这件事，所以想请你在方便的时候给我一些建议，或告诉我下一步更合适的做法。\n\n如果需要，我也可以先把背景信息整理成几句话发给你。谢谢。`,
    },
    {
      tone: "sincere",
      title: toneMeta.sincere.title,
      suitableFor: toneMeta.sincere.suitableFor,
      rationale: toneMeta.sincere.rationale,
      content: `${toneOpeners.sincere}\n\n这件事我其实想了挺久：${signal}。我有点担心自己表达得不够好，所以先直接说重点：${situation.ask}。\n\n你不用马上回复。如果你愿意听我多说一点，或给我一个很小的建议，我会很感谢。`,
    },
  ];

  return {
    options: adaptRecipient(options, recipient),
    rationale: `${preferredTone}${situation.card} 这组话术把情绪、背景和请求拆开：先说明来意，再给对方一个低压力的回应入口。`,
  };
}

function mockGenerateReviewSummary(input: ReviewSummaryInput): ReviewSummary {
  return {
    aiSummary: `这次真实行动已经被记录下来：${input.result}。你现在的感受是“${input.userFeeling}”，这比继续停在脑内反复推演更具体。`,
    nextStep: input.nextStep || "先给对方一点回应空间，只保留一个最小的下一步。",
  };
}

function inferEmotions(text: string) {
  const emotions = new Set<string>();

  if (/怕|担心|焦虑|尴尬|不好意思/.test(text)) {
    emotions.add("紧张");
  }

  if (/委屈|难过|失望|受伤/.test(text)) {
    emotions.add("难过");
  }

  if (/拒绝|边界|不想|没时间/.test(text)) {
    emotions.add("有压力");
  }

  if (/机会|申请|项目|请教|认识/.test(text)) {
    emotions.add("期待");
  }

  return Array.from(emotions).slice(0, 3);
}

function inferNeed(text: string, scenarioHint?: string) {
  if (/延期|来不及|ddl|deadline|没做完/.test(text)) {
    return "你真正想表达的是：我重视这件事，但需要诚实说明进度，并给出可兑现的新安排。";
  }

  if (/道歉|对不起|抱歉|误会/.test(text)) {
    return "你真正想表达的是：我愿意承认影响，也想用具体补救把关系往前推一点。";
  }

  if (/机会|实习|项目|导师|老师|组会|实验室/.test(text)) {
    return "你真正想表达的是：我重视这次机会，也希望对方知道我愿意认真准备，但不想显得冒犯。";
  }

  if (/队友|合作|ddl|进度|分工|作业/.test(text)) {
    return "你真正想表达的是：我希望协作更清楚、更公平，也希望把问题推进，而不是把关系弄僵。";
  }

  if (/拒绝|不想去|没时间|答应不了/.test(text)) {
    return "你真正想表达的是：我尊重对方，但这次需要给出边界，避免含糊拖延造成更大的误会。";
  }

  if (/认识|同学|学长|学姐|请教/.test(text)) {
    return "你真正想表达的是：我想自然地建立一次联系，并让对方知道这次开口有明确原因。";
  }

  return scenarioHint
    ? `你真正想表达的是：${scenarioHint}`
    : "你真正想表达的是：我想把真实想法说给对方听，同时保留分寸，让对方知道可以怎样回应。";
}

function adaptRecipient(options: RewriteResult[], recipient: string) {
  if (recipient === "对方") {
    return options;
  }

  return options.map((option) => ({
    ...option,
    suitableFor: `${option.suitableFor} 当前对象：${recipient}。`,
  }));
}

function extractSignal(rawText: string) {
  const sentences = rawText
    .replace(/\s+/g, " ")
    .split(/[。！？!?；;]/)
    .map((item) => item.trim())
    .filter(Boolean);

  const bestSentence = sentences.find((sentence) => sentence.length >= 12) ?? rawText.trim();
  const cleaned = bestSentence.replace(/[“”"]/g, "");

  if (cleaned.length <= 80) {
    return cleaned;
  }

  return `${cleaned.slice(0, 80)}...`;
}
