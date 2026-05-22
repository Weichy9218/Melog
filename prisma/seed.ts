import { PrismaClient } from "@prisma/client";

import { runMelogAgent } from "../lib/melog-agent/run-agent";

const prisma = new PrismaClient();

async function main() {
  await prisma.eventLog.deleteMany();
  await prisma.messageTurn.deleteMany();
  await prisma.session.deleteMany();

  const transcript = "我喜欢我的学姐，感谢她带我写论文，我想表白。";
  const result = await runMelogAgent(transcript);

  const session = await prisma.session.create({
    data: {
      status: "completed",
      title: result.ui.suggestedTitle,
      turns: {
        create: {
          inputMode: "text",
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
          copiedAt: new Date(),
        },
      },
    },
  });

  await prisma.eventLog.createMany({
    data: [
      {
        sessionId: session.id,
        name: "turn_created",
        payload: JSON.stringify({
          inputMode: "text",
          safetyMode: result.safety.mode,
          riskLevel: result.safety.riskLevel,
          intent: result.understanding.intent,
          deliveryMove: result.deliveryPlan.move,
        }),
      },
      {
        sessionId: session.id,
        name: "turn_copied",
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
