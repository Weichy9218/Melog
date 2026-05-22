import type { MelogIntent, RiskLevel } from "@/lib/melog-agent/schema";

export type Understanding = {
  intent: MelogIntent;
  targetPerson?: string;
  relationshipType?: string;
  emotionPrimary: string;
  emotionSecondary: string[];
  sensitivity: "low" | "medium" | "high";
  oneLineRead: string;
};

export function classifyTurn(transcript: string, riskLevel: RiskLevel): Understanding {
  if (isPaperReviewHelp(transcript)) {
    const targetPerson = inferTargetPerson(transcript) ?? "老师";

    return {
      intent: "paper_review_help",
      targetPerson,
      relationshipType: "advisor_or_boss",
      emotionPrimary: "受挫",
      emotionSecondary: unique(["想复盘", "担心毕业", "需要具体指导"]),
      sensitivity: "medium",
      oneLineRead: "你真正需要的不是宣布退学，而是请老师一起看拒稿原因，并确认下一步怎么改。",
    };
  }

  if (isAcademicExit(transcript)) {
    const targetPerson = inferTargetPerson(transcript) ?? "老师";

    return {
      intent: "academic_exit",
      targetPerson,
      relationshipType: "advisor_or_boss",
      emotionPrimary: "撑不住",
      emotionSecondary: unique(["压力大", "迷茫", "担心职业方向"]),
      sensitivity: "high",
      oneLineRead: "你不是在随口抱怨，而是已经很累了，也在认真考虑是否继续读下去。",
    };
  }

  if (/喜欢|表白|心意|爱慕/.test(transcript)) {
    const targetPerson = inferTargetPerson(transcript) ?? "对方";

    return {
      intent: "confess_affection",
      targetPerson,
      relationshipType: inferRelationshipType(targetPerson, transcript),
      emotionPrimary: "喜欢",
      emotionSecondary: unique(["感谢", /怕|担心/.test(transcript) ? "怕破坏关系" : "怕给对方压力"]),
      sensitivity: "medium",
      oneLineRead: `你想表达的是对${targetPerson}的感谢和喜欢，也希望这份坦诚不要变成压力。`,
    };
  }

  if (/拒绝|借钱|不想答应|答应不了|没法答应|不方便/.test(transcript)) {
    return {
      intent: "decline",
      targetPerson: inferTargetPerson(transcript) ?? "朋友",
      relationshipType: "friend_or_peer",
      emotionPrimary: "为难",
      emotionSecondary: unique(["想保留关系", "需要边界"]),
      sensitivity: "medium",
      oneLineRead: "你想保留关系，但这次需要清楚拒绝，避免含糊拖延。",
    };
  }

  if (/导师|老师|老板|进组|实验室|申请/.test(transcript)) {
    const targetPerson = inferTargetPerson(transcript) ?? "老师";

    return {
      intent: /约|聊|谈/.test(transcript) ? "request_meeting" : "ask_for_help",
      targetPerson,
      relationshipType: "advisor_or_boss",
      emotionPrimary: "期待",
      emotionSecondary: unique(["紧张", "怕打扰"]),
      sensitivity: "medium",
      oneLineRead: `你想认真向${targetPerson}开口，同时不希望这条消息显得草率或打扰。`,
    };
  }

  if (/队友|合作|进度|拖|ddl|deadline|分工/.test(transcript)) {
    return {
      intent: "explain",
      targetPerson: inferTargetPerson(transcript) ?? "队友",
      relationshipType: "teammate",
      emotionPrimary: "着急",
      emotionSecondary: unique(["想推进", "不想指责"]),
      sensitivity: "medium",
      oneLineRead: "你想把协作问题说清楚，但不想让沟通变成单纯指责。",
    };
  }

  if (/道歉|对不起|抱歉/.test(transcript)) {
    return {
      intent: "apologize",
      targetPerson: inferTargetPerson(transcript) ?? "对方",
      relationshipType: "relationship",
      emotionPrimary: "愧疚",
      emotionSecondary: unique(["想修复", "想补救"]),
      sensitivity: "medium",
      oneLineRead: "你想承认影响，也希望用具体行动把关系往回拉一点。",
    };
  }

  return {
    intent: "unknown",
    targetPerson: inferTargetPerson(transcript) ?? "对方",
    relationshipType: "relationship",
    emotionPrimary: riskLevel === "medium" ? "低落" : "卡住",
    emotionSecondary: inferSecondaryEmotions(transcript),
    sensitivity: riskLevel === "medium" ? "medium" : "low",
    oneLineRead: "你想让对方听懂真实来意，同时希望第一条消息不要太重。",
  };
}

function isAcademicExit(transcript: string) {
  return /(不想读博|退学|不读了|继续读下去|博士|读博)/.test(transcript) && /(导师|老师|老板|课题组|科研|论文|找不到工作|压力)/.test(transcript);
}

function isPaperReviewHelp(transcript: string) {
  return /(论文|文章|稿件|投稿|审稿|拒稿|被拒|rebuttal|review)/i.test(transcript) && /(分析|原因|意见|修改|帮忙|看看|指导|建议|毕业|毕不了业)/.test(transcript);
}

function inferTargetPerson(transcript: string) {
  const targets = ["老板", "导师", "老师", "学姐", "学长", "朋友", "队友", "同学", "室友", "妈妈", "爸爸", "对象", "前任"];
  return targets.find((target) => transcript.includes(target));
}

function inferRelationshipType(targetPerson: string, transcript: string) {
  if (/老板|导师|老师/.test(targetPerson)) {
    return "advisor_or_boss";
  }

  if (/学姐|学长/.test(targetPerson)) {
    return /论文|项目|申请/.test(transcript) ? "senior_peer" : "senior";
  }

  if (/队友/.test(targetPerson)) {
    return "teammate";
  }

  if (/朋友|同学|室友/.test(targetPerson)) {
    return "peer";
  }

  return "relationship";
}

function inferSecondaryEmotions(transcript: string) {
  const emotions: string[] = [];

  if (/感谢|谢谢/.test(transcript)) {
    emotions.push("感谢");
  }

  if (/怕|担心|紧张|焦虑|尴尬|不好意思/.test(transcript)) {
    emotions.push("紧张");
  }

  if (/委屈|难过|失望|受伤|压力/.test(transcript)) {
    emotions.push("难过");
  }

  return unique(emotions.length > 0 ? emotions : ["想说清楚"]);
}

function unique(values: string[]) {
  return Array.from(new Set(values)).filter(Boolean);
}
