import type { TurnResult } from "@/hooks/use-turn-submit";

const moveLabels: Record<TurnResult["deliveryPlan"]["move"], string> = {
  ask_for_meeting: "先约一次正式沟通",
  direct_message: "直接发出真实意思",
  safety_support: "先争取现实支持",
  set_boundary: "边界先说清楚",
  soft_opening: "先打开一个轻量入口",
};

export function DecisionBrief({ copied, result }: { copied: boolean; result: TurnResult }) {
  const nextStep = getNextStep(result);

  return (
    <section className={copied ? "decision-brief decision-brief-done" : "decision-brief"} aria-label="Melog 的判断">
      <div className="decision-brief-main">
        <p className="decision-kicker">{copied ? "已复制，可以离开 Melog" : "Melog 已替你判断"}</p>
        <h2>{copied ? "现在去发给真人" : moveLabels[result.deliveryPlan.move]}</h2>
        <p>{copied ? "这次开口已经准备好。Melog 已保存这条草稿，历史里可以回看，但现在最重要的是把它贴到真实对话里。" : result.melogReason}</p>
      </div>
      <div className="decision-next">
        <span>下一步</span>
        <p>{copied ? "打开微信或你要使用的对话窗口，粘贴这条消息。发出后可以回到这里再开始下一句。" : nextStep}</p>
      </div>
    </section>
  );
}

function getNextStep(result: TurnResult) {
  if (result.safety.shouldBlock || result.deliveryPlan.move === "safety_support") {
    return "先把这条消息发给现实里可信任的人，让对方知道你现在需要支持。";
  }

  if (result.deliveryPlan.move === "ask_for_meeting") {
    return "复制后先发出去，目标是约到一次正式沟通，不在第一条消息里讲完所有细节。";
  }

  if (result.deliveryPlan.move === "set_boundary") {
    return "确认语气像你，就直接复制发出；边界类消息不要再补很多解释。";
  }

  if (result.deliveryPlan.move === "direct_message") {
    return "确认这句话像你本人，就可以复制发给对方，然后给对方一点回应时间。";
  }

  return "复制后先打开一个轻量对话入口，让对方愿意接住下一句。";
}
