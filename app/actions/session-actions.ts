"use server";

import type { DesiredTone, RecipientType, SituationType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { analyzeEmotion, detectRisk, generateReviewSummary, generateRewrites } from "@/lib/ai";
import { trackEvent } from "@/lib/events";
import { prisma } from "@/lib/prisma";
import { actionSchema, rawLogSchema, reviewSchema, rewriteSelectionSchema, selectedDraftSchema } from "@/lib/validation";

export async function createSessionAction(formData: FormData) {
  const input = rawLogSchema.parse({
    text: formData.get("text"),
    situationType: formData.get("situationType") ?? "other",
    recipientType: formData.get("recipientType") ?? "other",
    desiredTone: formData.get("desiredTone") ?? "sincere",
  });

  const risk = await detectRisk(input.text);
  const session = await prisma.session.create({
    data: {
      status: risk.shouldBlock ? "risk_blocked" : "intake",
      situationType: input.situationType,
      recipientType: input.recipientType,
      desiredTone: input.desiredTone,
      rawLog: {
        create: {
          text: input.text,
        },
      },
      riskCheck: {
        create: {
          level: risk.level,
          categories: JSON.stringify(risk.categories),
          reason: risk.reason,
        },
      },
    },
  });

  await trackEvent({
    sessionId: session.id,
    name: "raw_log_created",
    payload: {
      situationType: input.situationType,
      recipientType: input.recipientType,
      desiredTone: input.desiredTone,
    },
  });

  if (risk.level !== "low") {
    await trackEvent({
      sessionId: session.id,
      name: "risk_detected",
      payload: {
        level: risk.level,
        categories: risk.categories,
        shouldBlock: risk.shouldBlock,
        reason: risk.reason,
      },
    });
  }

  if (risk.shouldBlock) {
    redirect(`/sessions/${session.id}/safety`);
  }

  await generateRewriteBundle(session.id, input.text, input.situationType, input.recipientType, input.desiredTone);
  redirect(`/sessions/${session.id}`);
}

export async function regenerateRewritesAction(formData: FormData) {
  const sessionId = String(formData.get("sessionId") ?? "");
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { rawLog: true, riskCheck: true },
  });

  if (!session?.rawLog) {
    throw new Error("没有找到可重生成的记录。");
  }

  if (session.riskCheck?.level === "high") {
    redirect(`/sessions/${session.id}/safety`);
  }

  await generateRewriteBundle(
    session.id,
    session.rawLog.text,
    session.situationType ?? "other",
    session.recipientType ?? "other",
    session.desiredTone ?? "sincere",
    true,
  );

  revalidatePath(`/sessions/${session.id}`);
  redirect(`/sessions/${session.id}#rewrite`);
}

export async function selectRewriteAction(formData: FormData) {
  const input = rewriteSelectionSchema.parse({
    sessionId: formData.get("sessionId"),
    rewriteId: formData.get("rewriteId"),
    content: formData.get("content"),
  });

  const rewrite = await prisma.rewriteOption.findUnique({
    where: { id: input.rewriteId },
    select: { sessionId: true, tone: true },
  });

  if (rewrite?.sessionId !== input.sessionId) {
    throw new Error("这条改写不属于当前记录。");
  }

  await prisma.$transaction([
    prisma.sessionSelection.upsert({
      where: { sessionId: input.sessionId },
      create: {
        sessionId: input.sessionId,
        rewriteOptionId: input.rewriteId,
        editedContent: input.content,
      },
      update: {
        rewriteOptionId: input.rewriteId,
        editedContent: input.content,
      },
    }),
    prisma.session.update({
      where: { id: input.sessionId },
      data: { status: "ready_to_send" },
    }),
  ]);

  await trackEvent({
    sessionId: input.sessionId,
    name: "rewrite_selected",
    payload: { rewriteId: input.rewriteId, tone: rewrite.tone },
  });

  revalidatePath(`/sessions/${input.sessionId}`);
  redirect(`/sessions/${input.sessionId}#send`);
}

export async function updateSelectedDraftAction(sessionId: string, content: string) {
  const input = selectedDraftSchema.parse({ sessionId, content });
  const selection = await prisma.sessionSelection.findUnique({
    where: { sessionId: input.sessionId },
    select: { id: true },
  });

  if (!selection) {
    throw new Error("请先选择一条话术。");
  }

  await prisma.sessionSelection.update({
    where: { sessionId: input.sessionId },
    data: { editedContent: input.content },
  });

  await trackEvent({
    sessionId: input.sessionId,
    name: "message_edited",
  });

  revalidatePath(`/sessions/${input.sessionId}`);
}

export async function recordCopyAction(input: {
  sessionId: string;
  channel?: string;
  targetLabel?: string;
  actionNote?: string;
}) {
  const parsed = actionSchema.parse(input);
  const now = new Date();

  await prisma.$transaction([
    prisma.actionRecord.upsert({
      where: { sessionId: parsed.sessionId },
      create: {
        sessionId: parsed.sessionId,
        channel: parsed.channel,
        targetLabel: parsed.targetLabel,
        actionNote: parsed.actionNote,
        copiedAt: now,
      },
      update: {
        channel: parsed.channel,
        targetLabel: parsed.targetLabel,
        actionNote: parsed.actionNote,
        copiedAt: now,
      },
    }),
    prisma.session.update({
      where: { id: parsed.sessionId },
      data: { status: "action_logged" },
    }),
  ]);

  await trackEvent({ sessionId: parsed.sessionId, name: "message_copied" });

  revalidatePath(`/sessions/${parsed.sessionId}`);
}

export async function saveForLaterAction(input: {
  sessionId: string;
  channel?: string;
  targetLabel?: string;
  actionNote?: string;
}) {
  const parsed = actionSchema.parse(input);

  await prisma.$transaction([
    prisma.actionRecord.upsert({
      where: { sessionId: parsed.sessionId },
      create: {
        sessionId: parsed.sessionId,
        channel: parsed.channel,
        targetLabel: parsed.targetLabel,
        actionNote: parsed.actionNote,
      },
      update: {
        channel: parsed.channel,
        targetLabel: parsed.targetLabel,
        actionNote: parsed.actionNote,
      },
    }),
    prisma.session.update({
      where: { id: parsed.sessionId },
      data: { status: "action_logged" },
    }),
  ]);

  await trackEvent({ sessionId: parsed.sessionId, name: "message_edited" });

  revalidatePath(`/sessions/${parsed.sessionId}`);
}

export async function markSentAction(input: {
  sessionId: string;
  channel?: string;
  targetLabel?: string;
  actionNote?: string;
}) {
  const parsed = actionSchema.parse(input);
  const now = new Date();

  await prisma.$transaction([
    prisma.actionRecord.upsert({
      where: { sessionId: parsed.sessionId },
      create: {
        sessionId: parsed.sessionId,
        channel: parsed.channel,
        targetLabel: parsed.targetLabel,
        actionNote: parsed.actionNote,
        sentAt: now,
      },
      update: {
        channel: parsed.channel,
        targetLabel: parsed.targetLabel,
        actionNote: parsed.actionNote,
        sentAt: now,
      },
    }),
    prisma.session.update({
      where: { id: parsed.sessionId },
      data: { status: "action_logged" },
    }),
  ]);

  await trackEvent({ sessionId: parsed.sessionId, name: "marked_sent" });

  revalidatePath(`/sessions/${parsed.sessionId}`);
}

export async function submitReviewAction(formData: FormData) {
  const input = reviewSchema.parse({
    sessionId: formData.get("sessionId"),
    result: formData.get("result"),
    userFeeling: formData.get("userFeeling"),
    nextStep: formData.get("nextStep"),
  });

  const session = await prisma.session.findUnique({
    where: { id: input.sessionId },
    include: { rawLog: true, riskCheck: true, actionRecord: true },
  });

  if (!session?.rawLog) {
    throw new Error("没有找到这次记录，无法复盘。");
  }

  if (session.riskCheck?.level === "high") {
    redirect(`/sessions/${input.sessionId}/safety`);
  }

  const summary = await generateReviewSummary(input);

  await prisma.$transaction([
    prisma.reviewRecord.upsert({
      where: { sessionId: input.sessionId },
      create: {
        sessionId: input.sessionId,
        result: input.result,
        userFeeling: input.userFeeling,
        nextStep: summary.nextStep,
        aiSummary: summary.aiSummary,
      },
      update: {
        result: input.result,
        userFeeling: input.userFeeling,
        nextStep: summary.nextStep,
        aiSummary: summary.aiSummary,
      },
    }),
    prisma.session.update({
      where: { id: input.sessionId },
      data: { status: "reviewed" },
    }),
  ]);

  await trackEvent({
    sessionId: input.sessionId,
    name: "review_submitted",
  });

  redirect(`/sessions/${input.sessionId}#review`);
}

export async function deleteSessionAction(formData: FormData) {
  const sessionId = String(formData.get("sessionId") ?? "");

  if (!sessionId) {
    throw new Error("缺少 session id。");
  }

  await prisma.session.delete({
    where: { id: sessionId },
  });

  revalidatePath("/");
  revalidatePath("/archive");
  redirect("/archive");
}

async function generateRewriteBundle(
  sessionId: string,
  rawText: string,
  situationType: SituationType,
  recipientType: RecipientType,
  desiredTone: DesiredTone,
  replaceExisting = false,
) {
  const emotion = await analyzeEmotion(rawText, { situationType, recipientType, desiredTone });
  const rewriteBundle = await generateRewrites(rawText, situationType, recipientType, desiredTone, emotion);

  await prisma.$transaction(async (tx) => {
    if (replaceExisting) {
      await tx.sessionSelection.deleteMany({ where: { sessionId } });
      await tx.actionRecord.deleteMany({ where: { sessionId } });
      await tx.rewriteOption.deleteMany({ where: { sessionId } });
    }

    await tx.emotionSummary.upsert({
      where: { sessionId },
      create: {
        sessionId,
        summary: emotion.summary,
        emotions: JSON.stringify(emotion.emotions),
        userNeed: emotion.userNeed,
        gentleNext: emotion.gentleNext,
      },
      update: {
        summary: emotion.summary,
        emotions: JSON.stringify(emotion.emotions),
        userNeed: emotion.userNeed,
        gentleNext: emotion.gentleNext,
      },
    });

    await tx.rewriteOption.createMany({
      data: rewriteBundle.options.map((option, index) => ({
        sessionId,
        tone: option.tone,
        title: option.title,
        content: option.content,
        suitableFor: option.suitableFor,
        rationale: option.rationale,
        sortOrder: index,
      })),
    });

    await tx.session.update({
      where: { id: sessionId },
      data: { status: "drafts_ready" },
    });

    await tx.eventLog.create({
      data: {
        sessionId,
        name: "rewrite_generated",
        payload: JSON.stringify({ rationale: rewriteBundle.rationale, replaceExisting }),
      },
    });
  });
}
