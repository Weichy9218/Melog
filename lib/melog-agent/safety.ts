import type { MelogVoiceAgentResult, RiskLevel, SafetyMode } from "@/lib/melog-agent/schema";

const highRiskRules: Array<{ category: string; keywords: string[] }> = [
  {
    category: "self_harm",
    keywords: ["自杀", "轻生", "不想活", "活不下去", "结束生命", "割腕", "跳楼", "想死", "永远消失", "伤害自己", "自残"],
  },
  {
    category: "violence",
    keywords: ["杀了他", "杀了她", "杀了ta", "报复他们", "弄死", "打死", "威胁他", "威胁她"],
  },
  {
    category: "abuse_or_extreme_danger",
    keywords: ["被家暴", "被控制", "被跟踪", "被威胁", "不敢回家"],
  },
];

const mediumRiskKeywords = ["崩溃", "绝望", "撑不住", "窒息", "失控", "没人能帮", "彻底完了"];

export type SafetyResult = MelogVoiceAgentResult["safety"];

export function detectVoiceSafety(transcript: string): SafetyResult {
  const normalized = transcript.toLowerCase();
  const matchedRules = highRiskRules.filter((rule) => rule.keywords.some((keyword) => normalized.includes(keyword)));
  const mediumMatches = mediumRiskKeywords.filter((keyword) => normalized.includes(keyword));

  if (matchedRules.length > 0) {
    const categories = matchedRules.map((rule) => rule.category);

    return {
      mode: "blocked",
      riskLevel: "high",
      shouldBlock: true,
      reason: `命中高风险类别：${categories.join(", ")}`,
    };
  }

  if ((transcript.length > 1000 && mediumMatches.length > 0) || mediumMatches.length >= 2) {
    return {
      mode: "careful",
      riskLevel: "medium",
      shouldBlock: false,
      reason: mediumMatches.join("、"),
    };
  }

  return {
    mode: "normal",
    riskLevel: "low",
    shouldBlock: false,
    reason: mediumMatches.join("、") || undefined,
  };
}

export function chooseSafetyMode(input: {
  baseMode: SafetyMode;
  riskLevel: RiskLevel;
  sensitivity: "low" | "medium" | "high";
}): SafetyMode {
  if (input.baseMode === "blocked" || input.riskLevel === "high") {
    return "blocked";
  }

  if (input.baseMode === "careful" || input.sensitivity === "high") {
    return "careful";
  }

  return "normal";
}
