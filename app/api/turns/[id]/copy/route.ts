import { NextResponse } from "next/server";

import { trackEvent } from "@/lib/events";
import { copyTurnRequestSchema } from "@/lib/melog-agent/schema";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id: turnId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = copyTurnRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_request",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const turn = await prisma.messageTurn.findUnique({
    where: { id: turnId },
    select: { id: true, sessionId: true },
  });

  if (!turn) {
    return NextResponse.json({ error: "turn_not_found" }, { status: 404 });
  }

  const copiedAt = new Date();

  await prisma.messageTurn.update({
    where: { id: turn.id },
    data: {
      copiedAt,
      draftText: parsed.data.editedText,
    },
  });

  await trackEvent({
    sessionId: turn.sessionId,
    name: "turn_copied",
    payload: { turnId: turn.id, edited: Boolean(parsed.data.editedText) },
  });

  return NextResponse.json({
    ok: true,
    copiedAt: copiedAt.toISOString(),
  });
}
