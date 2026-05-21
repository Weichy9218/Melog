import type { Channel, DesiredTone, RecipientType, SessionStatus, SituationType, ToneType } from "@prisma/client";

export const stageLabels = ["写下", "理解", "话术", "行动", "复盘"] as const;

export const situationOptions: Array<{ value: SituationType; label: string }> = [
  { value: "ask_advice", label: "请教" },
  { value: "seek_opportunity", label: "求机会" },
  { value: "explain_delay", label: "解释延期" },
  { value: "team_communication", label: "团队沟通" },
  { value: "decline", label: "拒绝别人" },
  { value: "apologize", label: "道歉" },
  { value: "social_icebreak", label: "社交破冰" },
  { value: "ask_meetup", label: "约聊" },
  { value: "repair_relationship", label: "修复关系" },
  { value: "other", label: "其他" },
];

export const recipientOptions: Array<{ value: RecipientType; label: string }> = [
  { value: "friend", label: "朋友" },
  { value: "classmate", label: "同学" },
  { value: "teammate", label: "队友" },
  { value: "senior", label: "学长学姐" },
  { value: "teacher", label: "老师" },
  { value: "external_peer", label: "外校同学" },
  { value: "other", label: "其他" },
];

export const desiredToneOptions: Array<{ value: DesiredTone; label: string }> = [
  { value: "light", label: "轻松" },
  { value: "formal", label: "正式" },
  { value: "sincere", label: "真诚" },
];

export const toneLabels: Record<ToneType, string> = {
  light: "轻松版",
  formal: "正式版",
  sincere: "真诚版",
};

export const channelOptions: Array<{ value: Channel; label: string }> = [
  { value: "wechat", label: "微信" },
  { value: "qq", label: "QQ" },
  { value: "email", label: "邮件" },
  { value: "xiaohongshu", label: "小红书私信" },
  { value: "custom", label: "自定义" },
];

export const statusLabels: Record<SessionStatus, string> = {
  intake: "刚写下",
  risk_blocked: "安全提示",
  drafts_ready: "可选择话术",
  ready_to_send: "待发送",
  action_logged: "已行动",
  reviewed: "已复盘",
};
