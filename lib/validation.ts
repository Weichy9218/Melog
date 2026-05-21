import { z } from "zod";

export const rawLogSchema = z.object({
  text: z.string().trim().min(8, "先写下至少 8 个字，Melog 才能帮你整理。").max(4000),
  situationType: z.enum([
    "ask_advice",
    "seek_opportunity",
    "explain_delay",
    "team_communication",
    "decline",
    "apologize",
    "social_icebreak",
    "ask_meetup",
    "repair_relationship",
    "other",
  ]),
  recipientType: z.enum(["friend", "classmate", "teammate", "senior", "teacher", "external_peer", "other"]),
  desiredTone: z.enum(["light", "formal", "sincere"]),
});

export const rewriteSelectionSchema = z.object({
  sessionId: z.string().cuid(),
  rewriteId: z.string().cuid(),
  content: z.string().trim().min(1).max(4000),
});

export const actionSchema = z.object({
  sessionId: z.string().cuid(),
  channel: z.enum(["wechat", "qq", "email", "xiaohongshu", "custom"]).optional(),
  targetLabel: z.string().trim().max(80).optional(),
  actionNote: z.string().trim().max(600).optional(),
});

export const reviewSchema = z.object({
  sessionId: z.string().cuid(),
  result: z.string().trim().min(1, "简单记录对方反应或当前结果。").max(1200),
  userFeeling: z.string().trim().min(1, "写一点现在的感受。").max(600),
  nextStep: z.string().trim().min(1, "写一个下一步准备。").max(600),
});

export const selectedDraftSchema = z.object({
  sessionId: z.string().cuid(),
  content: z.string().trim().min(1).max(4000),
});

export type RawLogInput = z.infer<typeof rawLogSchema>;
export type RewriteSelectionInput = z.infer<typeof rewriteSelectionSchema>;
export type ActionInput = z.infer<typeof actionSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
