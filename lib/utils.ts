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
  title?: string | null;
  voiceTurns?: Array<{
    sendableTitle?: string | null;
    oneLineRead?: string | null;
    riskLevel?: string | null;
  }> | null;
}) {
  const latestTurn = input.voiceTurns?.[0];

  if (latestTurn?.riskLevel === "high") {
    return "需要先暂停整理的一次开口";
  }

  if (input.title) {
    return compactGoal(input.title);
  }

  if (latestTurn?.sendableTitle) {
    return compactGoal(latestTurn.sendableTitle);
  }

  return latestTurn?.oneLineRead ? compactGoal(latestTurn.oneLineRead) : "一次想说出口的话";
}

function compactGoal(text: string) {
  const cleaned = text
    .replace(/^你其实想表达：?/, "")
    .replace(/^我其实想表达：?/, "")
    .replace(/\s+/g, " ")
    .trim();

  return excerpt(cleaned, 30);
}
