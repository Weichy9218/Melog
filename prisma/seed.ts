import { PrismaClient } from "@prisma/client";

import { analyzeEmotion, detectRisk, generateReviewSummary, generateRewrites } from "../lib/ai";

const prisma = new PrismaClient();

async function main() {
  await prisma.eventLog.deleteMany();
  await prisma.reviewRecord.deleteMany();
  await prisma.actionRecord.deleteMany();
  await prisma.sessionSelection.deleteMany();
  await prisma.rewriteOption.deleteMany();
  await prisma.emotionSummary.deleteMany();
  await prisma.riskCheck.deleteMany();
  await prisma.rawLog.deleteMany();
  await prisma.session.deleteMany();

  const rawText =
    "我想联系一个做 HCI 的学长请教申请和项目经历，但感觉自己现在准备得不够好，怕发过去太突兀，也怕对方觉得我只是来占用时间。其实我想问的是怎么开始准备作品集，以及有没有什么我可以先补的方向。";

  const risk = await detectRisk(rawText);
  const emotion = await analyzeEmotion(rawText, {
    situationType: "ask_advice",
    recipientType: "senior",
    desiredTone: "sincere",
  });
  const rewrites = await generateRewrites(rawText, "ask_advice", "senior", "sincere", emotion);
  const review = await generateReviewSummary({
    result: "我把真诚版稍微缩短后发给了学长，目前还在等回复。",
    userFeeling: "发出去之后还有点紧张，但比一直拖着舒服。",
    nextStep: "如果两天后没有回复，就礼貌补充一句，不连续催。",
  });

  const session = await prisma.session.create({
    data: {
      status: "reviewed",
      situationType: "ask_advice",
      recipientType: "senior",
      desiredTone: "sincere",
      rawLog: {
        create: {
          text: rawText,
        },
      },
      riskCheck: {
        create: {
          level: risk.level,
          categories: JSON.stringify(risk.categories),
          reason: risk.reason,
        },
      },
      emotionSummary: {
        create: {
          summary: emotion.summary,
          emotions: JSON.stringify(emotion.emotions),
          userNeed: emotion.userNeed,
          gentleNext: emotion.gentleNext,
        },
      },
      rewriteOptions: {
        create: rewrites.options.map((option, index) => ({
          tone: option.tone,
          title: option.title,
          content: option.content,
          suitableFor: option.suitableFor,
          rationale: option.rationale,
          sortOrder: index,
        })),
      },
    },
    include: {
      rewriteOptions: true,
    },
  });

  const selectedRewrite = session.rewriteOptions.find((option) => option.tone === "sincere") ?? session.rewriteOptions[0];

  await prisma.sessionSelection.create({
    data: {
      sessionId: session.id,
      rewriteOptionId: selectedRewrite.id,
      editedContent: selectedRewrite.content,
    },
  });

  await prisma.actionRecord.create({
    data: {
      sessionId: session.id,
      channel: "wechat",
      targetLabel: "HCI 学长",
      copiedAt: new Date(),
      sentAt: new Date(),
    },
  });

  await prisma.reviewRecord.create({
    data: {
      sessionId: session.id,
      result: "我把真诚版稍微缩短后发给了学长，目前还在等回复。",
      userFeeling: "发出去之后还有点紧张，但比一直拖着舒服。",
      nextStep: review.nextStep,
      aiSummary: review.aiSummary,
    },
  });

  await prisma.eventLog.createMany({
    data: [
      { sessionId: session.id, name: "raw_log_created", payload: JSON.stringify({ riskLevel: risk.level }) },
      { sessionId: session.id, name: "rewrite_generated", payload: JSON.stringify({ rationale: rewrites.rationale }) },
      { sessionId: session.id, name: "rewrite_selected", payload: JSON.stringify({ selectedTone: "sincere" }) },
      { sessionId: session.id, name: "message_copied" },
      { sessionId: session.id, name: "marked_sent" },
      { sessionId: session.id, name: "review_submitted" },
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
