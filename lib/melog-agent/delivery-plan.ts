import type { FirstMove, MelogVoiceAgentResult, SafetyMode } from "@/lib/melog-agent/schema";
import type { Understanding } from "@/lib/melog-agent/classify";

export type DeliveryPlan = MelogVoiceAgentResult["deliveryPlan"];

export function createDeliveryPlan(understanding: Understanding, safetyMode: SafetyMode): DeliveryPlan {
  if (safetyMode === "blocked") {
    return {
      goal: "先获得现实支持，而不是继续整理普通关系话术。",
      strategy: "把消息发给可信任的人，让对方知道你现在需要陪伴和协助。",
      shouldAvoid: ["继续独处", "把危险内容改写成普通表达", "让 AI 替代现实支持"],
      firstMove: "safety_support",
    };
  }

  if (understanding.intent === "academic_exit") {
    return {
      goal: "和导师/老板约一次认真沟通，说明状态、困难、选择和影响。",
      strategy: "先约谈，不在第一条消息里直接宣布退学决定，降低冲击并给对方认真回应的空间。",
      shouldAvoid: ["第一条消息直接宣布退学", "把压力全部倾倒给导师", "写成临时情绪爆发"],
      firstMove: "ask_for_meeting",
    };
  }

  if (understanding.intent === "paper_review_help") {
    return {
      goal: "请老师帮忙复盘拒稿原因，并约定下一步修改策略。",
      strategy: "先承认自己受挫，再把请求落到具体问题：能否一起看评审意见、判断主要原因和下一轮修改重点。",
      shouldAvoid: ["直接说自己毕不了业", "把情绪压力全部丢给老师", "只说难受但不给出具体请求"],
      firstMove: "ask_for_meeting",
    };
  }

  if (understanding.intent === "confess_affection") {
    return {
      goal: "坦诚表达喜欢和感谢，同时给对方明确退路。",
      strategy: "直接表达心意，但避免压迫和索要即时回应。",
      shouldAvoid: ["要求对方马上表态", "把感谢写成道德压力", "过度暧昧或油腻"],
      firstMove: "send_direct_message",
    };
  }

  if (understanding.intent === "decline" || understanding.intent === "set_boundary") {
    return {
      goal: "清楚拒绝，同时保留关系里的尊重。",
      strategy: "先给结论，再说明边界，不用过度补偿。",
      shouldAvoid: ["含糊拖延", "过度道歉", "给出自己做不到的替代承诺"],
      firstMove: "set_boundary",
    };
  }

  if (understanding.intent === "ask_for_help" || understanding.intent === "request_meeting") {
    return {
      goal: "让对方快速理解来意，并容易判断是否方便回应。",
      strategy: "把请求缩小成一次明确沟通或一个具体问题。",
      shouldAvoid: ["一上来抛出太多背景", "让对方猜你的具体需求", "要求即时回复"],
      firstMove: "soft_opening",
    };
  }

  return {
    goal: "让对方理解真实来意，并给一个容易回应的入口。",
    strategy: "先铺垫来意，再提出一个轻量可回应的下一步。",
    shouldAvoid: ["照搬原始情绪", "写成泛泛解释", "把问题说得过大"],
    firstMove: inferDefaultFirstMove(understanding),
  };
}

function inferDefaultFirstMove(understanding: Understanding): FirstMove {
  if (understanding.sensitivity === "high") {
    return "ask_for_meeting";
  }

  if (understanding.sensitivity === "medium") {
    return "soft_opening";
  }

  return "send_direct_message";
}
