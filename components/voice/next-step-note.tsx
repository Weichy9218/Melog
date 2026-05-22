import type { VoiceTurnResult } from "@/hooks/use-voice-turn";

export function NextStepNote({ result }: { result: VoiceTurnResult }) {
  const nextStep = getNextStep(result);

  return (
    <section className="next-step-note grid gap-2">
      <p className="text-sm font-medium text-muted-foreground">下一步</p>
      <p className="text-base leading-7 text-foreground">{nextStep.primary}</p>
      <p className="text-sm leading-6 text-muted-foreground">{nextStep.secondary}</p>
    </section>
  );
}

function getNextStep(result: VoiceTurnResult) {
  if (result.safety.shouldBlock || result.deliveryPlan.firstMove === "safety_support") {
    return {
      primary: "先把这条消息发给现实里可信任的人。",
      secondary: "Melog 不继续生成普通关系话术；现在更重要的是让一个真实的人知道你需要支持。",
    };
  }

  if (result.deliveryPlan.firstMove === "ask_for_meeting") {
    return {
      primary: "复制后先发出去，目标是约到一次正式沟通。",
      secondary: "不要在第一条消息里把所有细节讲完；等对方答应时间后，再准备具体材料。",
    };
  }

  if (result.deliveryPlan.firstMove === "set_boundary") {
    return {
      primary: "复制后直接发，不要再补很多解释。",
      secondary: "边界类消息最怕越改越软；发出清楚结论，比继续铺垫更有效。",
    };
  }

  if (result.deliveryPlan.firstMove === "send_direct_message") {
    return {
      primary: "确认语气像你本人，就可以复制发给对方。",
      secondary: "发出后先给对方一点时间，不需要马上追问回应。",
    };
  }

  return {
    primary: "复制后先打开一个轻量对话入口。",
    secondary: "这条消息的目的不是一次讲完，而是让对方愿意接住下一句。",
  };
}
