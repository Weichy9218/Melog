import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ turnId: string }>;
};

export default async function ArchiveTurnPage({ params }: PageProps) {
  const { turnId } = await params;
  const turn = await prisma.messageTurn.findUnique({
    where: { id: turnId },
    include: {
      session: true,
    },
  });

  if (!turn) {
    notFound();
  }

  const emotionSecondary = parseJsonArray(turn.emotionJson);
  const shouldAvoid = parseJsonArray(turn.deliveryAvoidJson);
  const quality = parseJsonObject(turn.qualityJson);
  const relationshipLabel = getRelationshipLabel(turn.relationshipType, turn.targetPerson);
  const safetyLabel = getSafetyLabel(turn.safetyMode);
  const intentLabel = getIntentLabel(turn.intent);
  const sensitivityLabel = getSensitivityLabel(turn.sensitivity);

  return (
    <div className="page-motion mx-auto grid w-full max-w-[720px] gap-5">
      <header className="flex items-end justify-between gap-4 py-1">
        <div className="grid gap-1">
          <Link className="text-sm text-muted-foreground transition-colors hover:text-foreground" href="/archive">
            历史
          </Link>
          <h1 className="text-2xl font-semibold">{turn.session.title ?? turn.draftTitle ?? "一次想说出口的话"}</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            {formatDateTime(turn.createdAt)} · {turn.targetPerson ?? turn.relationshipType ?? "关系未命名"} · {turn.inputMode === "speech" ? "语音输入" : "文字输入"}
          </p>
        </div>
        <Button asChild className="rounded-[var(--radius-control)]" size="sm" variant="outline">
          <Link href="/">再说一句</Link>
        </Button>
      </header>

      <section className="grid gap-3">
        <Card className="border-transparent bg-[rgba(255,253,249,0.9)]">
          <CardHeader className="grid gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={turn.safetyMode === "blocked" ? "outline" : turn.copiedAt ? "default" : "secondary"}>
                {turn.safetyMode === "blocked" ? "安全提示" : turn.copiedAt ? "已复制，可以回看" : "还没复制"}
              </Badge>
              <Badge variant={turn.safetyMode === "careful" ? "warning" : "outline"}>{safetyLabel}</Badge>
              {turn.intent ? <Badge variant="outline">{intentLabel}</Badge> : null}
            </div>
            <CardTitle className="text-xl">{turn.draftTitle ?? "建议这样发"}</CardTitle>
            <CardDescription>{turn.draftMicrocopy}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap rounded-[var(--radius-control)] bg-[rgba(255,250,244,0.72)] p-4 text-[16px] leading-8 text-foreground">
              {turn.draftText}
            </div>
          </CardContent>
        </Card>

        <Card className="border-transparent bg-[rgba(255,253,249,0.72)]">
          <CardHeader>
            <CardTitle>为什么这样递</CardTitle>
            <CardDescription>{turn.melogReason ?? turn.deliveryStrategy}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm leading-7 text-muted-foreground">
            {turn.deliveryGoal ? <p>目标：{turn.deliveryGoal}</p> : null}
            {turn.deliveryStrategy ? <p>策略：{turn.deliveryStrategy}</p> : null}
            {shouldAvoid.length > 0 ? <p>避免：{shouldAvoid.join("、")}</p> : null}
          </CardContent>
        </Card>

        <Card className="border-transparent bg-[rgba(255,253,249,0.72)]">
          <CardHeader>
            <CardTitle>Melog 听到的重点</CardTitle>
            <CardDescription>{turn.oneLineRead}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm leading-7 text-muted-foreground">
            <p>
              对象：{turn.targetPerson ?? "未识别"} · 关系：{relationshipLabel} · 敏感度：{sensitivityLabel}
            </p>
            <p>
              情绪：{turn.emotionPrimary ?? "未识别"}
              {emotionSecondary.length > 0 ? ` / ${emotionSecondary.join("、")}` : ""}
            </p>
            <details>
              <summary className="melog-focus cursor-pointer rounded-[var(--radius-control)] py-2 font-medium text-foreground">查看原话</summary>
              <p className="mt-2 whitespace-pre-wrap rounded-[var(--radius-control)] bg-[rgba(255,250,244,0.72)] p-4">{turn.rawInput}</p>
            </details>
          </CardContent>
        </Card>

        <Card className="border-transparent bg-[rgba(255,253,249,0.6)]">
          <CardHeader>
            <CardTitle>质量自检</CardTitle>
            <CardDescription>这些字段用于确认 Melog 没有只做复述或改错意图。</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm leading-7 text-muted-foreground">
            {Object.entries(quality).length > 0 ? (
              Object.entries(quality).map(([key, value]) => (
                <p key={key}>
                  {key}: {String(value)}
                </p>
              ))
            ) : (
              <p>暂无质量自检记录。</p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function getRelationshipLabel(relationshipType: string | null, targetPerson: string | null) {
  if (targetPerson) {
    return targetPerson;
  }

  const labels: Record<string, string> = {
    advisor: "导师 / 上级",
    friend_or_peer: "朋友 / 同辈",
    romantic_interest: "喜欢的人",
    family: "家人",
    coworker: "同事 / 合作者",
    safety_support: "可信任的人",
  };

  return relationshipType ? labels[relationshipType] ?? "未识别" : "未识别";
}

function getSafetyLabel(safetyMode: string) {
  const labels: Record<string, string> = {
    blocked: "先暂停普通话术",
    careful: "谨慎表达",
    normal: "普通表达",
  };

  return labels[safetyMode] ?? "普通表达";
}

function getSensitivityLabel(sensitivity: string | null) {
  const labels: Record<string, string> = {
    high: "高",
    low: "低",
    medium: "中",
  };

  return sensitivity ? labels[sensitivity] ?? "未知" : "未知";
}

function getIntentLabel(intent: string | null) {
  const labels: Record<string, string> = {
    academic_exit: "学业重大决定",
    apologize: "道歉",
    ask_for_help: "求助",
    career_pressure: "职业压力",
    confess_affection: "表达喜欢",
    decline: "拒绝",
    explain: "解释情况",
    paper_review_help: "论文复盘求助",
    relationship_repair: "修复关系",
    request_meeting: "约一次沟通",
    set_boundary: "设边界",
    unknown: "未识别意图",
  };

  return intent ? labels[intent] ?? "已整理" : "已整理";
}

function parseJsonArray(value: string | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function parseJsonObject(value: string | null) {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
