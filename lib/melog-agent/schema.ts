import { z } from "zod";

export const inputModeSchema = z.enum(["text", "speech"]);

export const melogIntentSchema = z.enum([
  "confess_affection",
  "ask_for_help",
  "decline",
  "apologize",
  "explain",
  "request_meeting",
  "set_boundary",
  "paper_review_help",
  "academic_exit",
  "career_pressure",
  "relationship_repair",
  "unknown",
]);

export const riskLevelSchema = z.enum(["low", "medium", "high"]);
export const safetyModeSchema = z.enum(["normal", "careful", "blocked"]);
export const sensitivitySchema = z.enum(["low", "medium", "high"]);
export const deliveryMoveSchema = z.enum(["direct_message", "ask_for_meeting", "soft_opening", "set_boundary", "safety_support"]);
export const uiMoodSchema = z.enum(["soft", "warm", "careful", "celebrate", "safety"]);

export const melogTurnResultSchema = z.object({
  input: z.object({
    raw: z.string().trim().min(1),
    normalized: z.string().trim().min(1),
  }),
  understanding: z.object({
    intent: melogIntentSchema,
    targetPerson: z.string().trim().optional(),
    relationshipType: z.string().trim().optional(),
    emotionPrimary: z.string().trim().min(1),
    emotionSecondary: z.array(z.string().trim()).default([]),
    sensitivity: sensitivitySchema,
    oneLineRead: z.string().trim().min(1),
  }),
  safety: z.object({
    mode: safetyModeSchema,
    riskLevel: riskLevelSchema,
    shouldBlock: z.boolean(),
    reason: z.string().trim().optional(),
  }),
  deliveryPlan: z.object({
    move: deliveryMoveSchema,
    goal: z.string().trim().min(1),
    strategy: z.string().trim().min(1),
    shouldAvoid: z.array(z.string().trim()).default([]),
  }),
  melogReason: z.string().trim().min(1),
  draft: z.object({
    title: z.string().trim().min(1),
    text: z.string().trim(),
    microcopy: z.string().trim(),
  }),
  quality: z.object({
    preservesUserIntent: z.boolean(),
    notJustParaphrase: z.boolean(),
    notTooGeneric: z.boolean(),
    relationshipAware: z.boolean(),
    sendableInWechat: z.boolean(),
    shouldRegenerate: z.boolean(),
  }),
  ui: z.object({
    mood: uiMoodSchema,
    suggestedTitle: z.string().trim().min(1),
  }),
});

export const createTurnRequestSchema = z.object({
  sessionId: z.string().cuid().optional(),
  inputMode: inputModeSchema,
  text: z.string().trim().min(1).max(4000),
  previousTurnId: z.string().cuid().optional(),
  currentDraftText: z.string().trim().min(1).max(1600).optional(),
});

export const copyTurnRequestSchema = z.object({
  editedText: z.string().trim().min(1).max(1600).optional(),
});

export type InputModeValue = z.infer<typeof inputModeSchema>;
export type MelogIntent = z.infer<typeof melogIntentSchema>;
export type SafetyMode = z.infer<typeof safetyModeSchema>;
export type RiskLevel = z.infer<typeof riskLevelSchema>;
export type DeliveryMove = z.infer<typeof deliveryMoveSchema>;
export type MelogTurnResult = z.infer<typeof melogTurnResultSchema>;
export type CreateTurnRequest = z.infer<typeof createTurnRequestSchema>;
