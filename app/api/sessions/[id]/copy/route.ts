import { NextResponse } from "next/server";

import { copyVoiceTurnRequestSchema } from "@/lib/melog-agent/schema";
import { trackEvent } from "@/lib/events";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id: sessionId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = copyVoiceTurnRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_request",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const turn = await prisma.voiceTurn.findUnique({
    where: { id: parsed.data.turnId },
    select: { id: true, sessionId: true },
  });

  if (!turn || turn.sessionId !== sessionId) {
    return NextResponse.json({ error: "turn_not_found" }, { status: 404 });
  }

  const copiedAt = new Date();

  await prisma.voiceTurn.update({
    where: { id: turn.id },
    data: {
      copiedAt,
      sendableText: parsed.data.editedText,
    },
  });

  await trackEvent({
    sessionId,
    name: "voice_turn_copied",
    payload: { turnId: turn.id, edited: Boolean(parsed.data.editedText) },
  });

  return NextResponse.json({
    ok: true,
    copiedAt: copiedAt.toISOString(),
  });
}
