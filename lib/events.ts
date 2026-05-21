import type { EventName } from "@prisma/client";

import { prisma } from "@/lib/prisma";

type EventPayload = {
  sessionId?: string;
  name: EventName;
  payload?: Record<string, unknown>;
};

export async function trackEvent({ sessionId, name, payload }: EventPayload) {
  await prisma.eventLog.create({
    data: {
      sessionId,
      name,
      payload: payload ? JSON.stringify(payload) : undefined,
    },
  });
}
