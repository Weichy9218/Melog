import { NextResponse } from "next/server";

import { trackEvent } from "@/lib/events";
import { reviseMelogDraft } from "@/lib/melog-agent/run-agent";
import { createTurnRequestSchema, type MelogTurnResult } from "@/lib/melog-agent/schema";
import { getTurnProvider } from "@/lib/providers";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = createTurnRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_request",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const previousTurn = input.previousTurnId
    ? await prisma.messageTurn.findUnique({
        where: { id: input.previousTurnId },
      })
    : null;

  if (input.previousTurnId && !previousTurn) {
    return NextResponse.json({ error: "previous_turn_not_found" }, { status: 404 });
  }

  if (input.previousTurnId && !input.sessionId) {
    return NextResponse.json({ error: "session_required_for_revision" }, { status: 400 });
  }

  if (input.sessionId && previousTurn && input.sessionId !== previousTurn.sessionId) {
    return NextResponse.json({ error: "session_previous_turn_mismatch" }, { status: 409 });
  }

  const session = input.sessionId
    ? await prisma.session.update({
        where: { id: input.sessionId },
        data: { status: "processing" },
      })
    : await prisma.session.create({
        data: { status: "processing" },
      });

  const provider = getTurnProvider();
  const result = previousTurn
    ? reviseMelogDraft({
        instruction: input.text,
        previousResult: buildResultFromTurn(previousTurn),
        currentDraftText: input.currentDraftText,
      })
    : await provider.runTurn({
        inputMode: input.inputMode,
        text: input.text,
      });

  const turn = await prisma.messageTurn.create({
    data: {
      sessionId: session.id,
      inputMode: input.inputMode,
      rawInput: result.input.raw,
      normalizedInput: result.input.normalized,
      intent: result.understanding.intent,
      targetPerson: result.understanding.targetPerson,
      relationshipType: result.understanding.relationshipType,
      sensitivity: result.understanding.sensitivity,
      emotionPrimary: result.understanding.emotionPrimary,
      emotionJson: JSON.stringify(result.understanding.emotionSecondary),
      safetyMode: result.safety.mode,
      riskLevel: result.safety.riskLevel,
      riskJson: JSON.stringify(result.safety),
      deliveryMove: result.deliveryPlan.move,
      deliveryGoal: result.deliveryPlan.goal,
      deliveryStrategy: result.deliveryPlan.strategy,
      deliveryAvoidJson: JSON.stringify(result.deliveryPlan.shouldAvoid),
      melogReason: result.melogReason,
      draftTitle: result.draft.title,
      draftText: result.draft.text,
      draftMicrocopy: result.draft.microcopy,
      qualityJson: JSON.stringify(result.quality),
      oneLineRead: result.understanding.oneLineRead,
      uiMood: result.ui.mood,
    },
  });

  await prisma.session.update({
    where: { id: session.id },
    data: {
      status: result.safety.shouldBlock ? "risk_blocked" : "completed",
      title: result.ui.suggestedTitle,
    },
  });

  await trackEvent({
    sessionId: session.id,
    name: "turn_created",
    payload: {
      turnId: turn.id,
      inputMode: input.inputMode,
      safetyMode: result.safety.mode,
      riskLevel: result.safety.riskLevel,
      intent: result.understanding.intent,
      deliveryMove: result.deliveryPlan.move,
      previousTurnId: input.previousTurnId,
      isRevision: Boolean(input.previousTurnId),
    },
  });

  if (result.safety.riskLevel !== "low") {
    await trackEvent({
      sessionId: session.id,
      name: "risk_detected",
      payload: {
        turnId: turn.id,
        mode: result.safety.mode,
        level: result.safety.riskLevel,
        shouldBlock: result.safety.shouldBlock,
        reason: result.safety.reason,
      },
    });
  }

  if (result.quality.shouldRegenerate) {
    await trackEvent({
      sessionId: session.id,
      name: "quality_regenerated",
      payload: {
        turnId: turn.id,
        intent: result.understanding.intent,
      },
    });
  }

  return NextResponse.json({
    sessionId: session.id,
    turnId: turn.id,
    result,
  });
}

type StoredMessageTurn = NonNullable<Awaited<ReturnType<typeof prisma.messageTurn.findUnique>>>;

function buildResultFromTurn(turn: StoredMessageTurn): MelogTurnResult {
  return {
    input: {
      raw: turn.rawInput,
      normalized: turn.normalizedInput ?? turn.rawInput,
    },
    understanding: {
      intent: parseIntent(turn.intent),
      targetPerson: turn.targetPerson ?? undefined,
      relationshipType: turn.relationshipType ?? undefined,
      emotionPrimary: turn.emotionPrimary ?? "卡住",
      emotionSecondary: parseJsonArray(turn.emotionJson),
      sensitivity: parseSensitivity(turn.sensitivity),
      oneLineRead: turn.oneLineRead ?? "你想让对方听懂真实来意，同时希望第一条消息不要太重。",
    },
    safety: {
      mode: turn.safetyMode,
      riskLevel: parseRiskLevel(turn.riskLevel),
      shouldBlock: turn.safetyMode === "blocked",
      reason: parseJsonObject(turn.riskJson).reason,
    },
    deliveryPlan: {
      move: parseDeliveryMove(turn.deliveryMove),
      goal: turn.deliveryGoal ?? "让对方理解真实来意，并给一个容易回应的入口。",
      strategy: turn.deliveryStrategy ?? "先铺垫来意，再提出一个轻量可回应的下一步。",
      shouldAvoid: parseJsonArray(turn.deliveryAvoidJson),
    },
    melogReason: turn.melogReason ?? "我继续沿用上一版的递话策略，只调整表达方式。",
    draft: {
      title: turn.draftTitle ?? "建议这样发",
      text: turn.draftText ?? "",
      microcopy: turn.draftMicrocopy ?? "",
    },
    quality: {
      preservesUserIntent: true,
      notJustParaphrase: true,
      notTooGeneric: true,
      relationshipAware: Boolean(turn.targetPerson && turn.relationshipType),
      sendableInWechat: Boolean(turn.draftText),
      shouldRegenerate: false,
    },
    ui: {
      mood: parseUiMood(turn.uiMood),
      suggestedTitle: turn.draftTitle ?? "一次想说出口的话",
    },
  };
}

function parseJsonArray(value: string | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function parseJsonObject(value: string | null): { reason?: string } {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as { reason?: string }) : {};
  } catch {
    return {};
  }
}

function parseIntent(value: string | null): MelogTurnResult["understanding"]["intent"] {
  const intents: Array<MelogTurnResult["understanding"]["intent"]> = [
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
  ];

  return intents.find((intent) => intent === value) ?? "unknown";
}

function parseSensitivity(value: string | null): MelogTurnResult["understanding"]["sensitivity"] {
  return value === "high" || value === "medium" || value === "low" ? value : "low";
}

function parseRiskLevel(value: string | null): MelogTurnResult["safety"]["riskLevel"] {
  return value === "high" || value === "medium" || value === "low" ? value : "low";
}

function parseDeliveryMove(value: string | null): MelogTurnResult["deliveryPlan"]["move"] {
  const moves: Array<MelogTurnResult["deliveryPlan"]["move"]> = ["direct_message", "ask_for_meeting", "soft_opening", "set_boundary", "safety_support"];

  return moves.find((move) => move === value) ?? "soft_opening";
}

function parseUiMood(value: string | null): MelogTurnResult["ui"]["mood"] {
  const moods: Array<MelogTurnResult["ui"]["mood"]> = ["soft", "warm", "careful", "celebrate", "safety"];

  return moods.find((mood) => mood === value) ?? "soft";
}
