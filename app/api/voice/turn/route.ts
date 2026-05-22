import { NextResponse } from "next/server";

import { voiceTurnRequestSchema } from "@/lib/melog-agent/schema";
import { trackEvent } from "@/lib/events";
import { prisma } from "@/lib/prisma";
import { getVoiceProvider } from "@/lib/voice";

export async function POST(request: Request) {
  const formData = await request.formData();
  const audio = formData.get("audio");
  const parsed = voiceTurnRequestSchema.safeParse({
    sessionId: formData.get("sessionId") || undefined,
    mode: formData.get("mode") || "text",
    text: formData.get("text") || undefined,
  });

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

  if (input.mode === "text" && !input.text) {
    return NextResponse.json({ error: "missing_text" }, { status: 400 });
  }

  if (input.mode === "voice" && audio !== null && !(audio instanceof File)) {
    return NextResponse.json({ error: "invalid_audio" }, { status: 400 });
  }

  const session = input.sessionId
    ? await prisma.session.update({
        where: { id: input.sessionId },
        data: { status: "processing" },
      })
    : await prisma.session.create({
        data: { status: "processing" },
      });

  const provider = getVoiceProvider();
  let result;

  try {
    result = await provider.runTurn({
      mode: input.mode,
      text: input.text,
      audio: audio instanceof File ? audio : undefined,
    });
  } catch (error) {
    await prisma.session.update({
      where: { id: session.id },
      data: { status: "idle" },
    });

    if (error instanceof Error && error.message === "provider_stt_unavailable") {
      return NextResponse.json(
        {
          error: "stt_unavailable",
          message: "当前 Doubao/APIHY 配置没有可用的语音转文字端点。可以先用文字输入，Melog 会使用 Doubao 文本模型整理。",
        },
        { status: 422 },
      );
    }

    throw error;
  }

  const turn = await prisma.voiceTurn.create({
    data: {
      sessionId: session.id,
      inputMode: input.mode,
      transcript: result.transcript,
      intent: result.understanding.intent,
      targetPerson: result.understanding.targetPerson,
      relationshipType: result.understanding.relationshipType,
      sensitivity: result.understanding.sensitivity,
      emotionPrimary: result.understanding.emotionPrimary,
      emotionJson: JSON.stringify(result.understanding.emotionSecondary),
      safetyMode: result.safety.mode,
      riskLevel: result.safety.riskLevel,
      riskJson: JSON.stringify(result.safety),
      deliveryGoal: result.deliveryPlan.goal,
      deliveryStrategy: result.deliveryPlan.strategy,
      firstMove: result.deliveryPlan.firstMove,
      voiceReplyText: result.voiceReply.text,
      voiceReplyAudioKey: result.voiceReply.audioBase64,
      sendableTitle: result.sendable.title,
      sendableText: result.sendable.text,
      sendableMicrocopy: result.sendable.microcopy,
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
    name: "voice_turn_created",
    payload: {
      turnId: turn.id,
      mode: input.mode,
      safetyMode: result.safety.mode,
      riskLevel: result.safety.riskLevel,
      intent: result.understanding.intent,
      firstMove: result.deliveryPlan.firstMove,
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

  return NextResponse.json({
    sessionId: session.id,
    turnId: turn.id,
    transcript: result.transcript,
    understanding: {
      intent: result.understanding.intent,
      targetPerson: result.understanding.targetPerson,
      relationshipType: result.understanding.relationshipType,
      emotionPrimary: result.understanding.emotionPrimary,
      emotionSecondary: result.understanding.emotionSecondary,
      oneLineRead: result.understanding.oneLineRead,
    },
    safety: result.safety,
    deliveryPlan: result.deliveryPlan,
    voiceReplyText: result.voiceReply.text,
    voiceReplyAudioBase64: result.voiceReply.audioBase64,
    sendableTitle: result.sendable.title,
    sendableText: result.sendable.text,
    sendableMicrocopy: result.sendable.microcopy,
    quality: result.quality,
    ui: result.ui,
  });
}
