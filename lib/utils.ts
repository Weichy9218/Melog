import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function excerpt(text: string, maxLength = 84) {
  const normalized = text.replace(/\s+/g, " ").trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength)}...`;
}

export function sessionTitle(input: {
  emotionSummary?: { userNeed?: string | null; summary?: string | null } | null;
  rawLog?: {
    text?: string | null;
  } | null;
  riskCheck?: { level: string } | null;
  situationType?: string | null;
  recipientType?: string | null;
}) {
  if (input.riskCheck?.level === "high") {
    return "需要先暂停整理的一次开口";
  }

  if (input.emotionSummary?.userNeed) {
    return compactGoal(input.emotionSummary.userNeed);
  }

  if (input.emotionSummary?.summary) {
    return compactGoal(input.emotionSummary.summary);
  }

  if (input.situationType || input.recipientType) {
    return `${situationTitleMap[input.situationType ?? "other"] ?? "整理一段话"} · ${
      recipientTitleMap[input.recipientType ?? "other"] ?? "对方"
    }`;
  }

  return "未命名开口";
}

function compactGoal(text: string) {
  const cleaned = text
    .replace(/^你其实想表达：?/, "")
    .replace(/^我其实想表达：?/, "")
    .replace(/\s+/g, " ")
    .trim();

  return excerpt(cleaned, 30);
}

const situationTitleMap: Record<string, string> = {
  ask_advice: "请教一件事",
  seek_opportunity: "争取一个机会",
  explain_delay: "解释一次延期",
  team_communication: "推进一次沟通",
  decline: "清楚地拒绝",
  apologize: "认真道歉",
  social_icebreak: "自然地破冰",
  ask_meetup: "约一次聊聊",
  repair_relationship: "修复一次关系",
  other: "整理一段话",
};

const recipientTitleMap: Record<string, string> = {
  friend: "朋友",
  classmate: "同学",
  teammate: "队友",
  senior: "学长学姐",
  teacher: "老师",
  external_peer: "外校同学",
  other: "对方",
};
