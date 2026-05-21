import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { submitReviewAction } from "@/app/actions/session-actions";
import { ActionForm } from "@/components/action-form";
import { AiLabel } from "@/components/ai-label";
import { Field } from "@/components/field";
import { RegenerateRewriteForm } from "@/components/regenerate-rewrite-form";
import { RewriteChoice } from "@/components/rewrite-choice";
import { Stepper } from "@/components/stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { recipientOptions, situationOptions, statusLabels } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatDateTime, sessionTitle } from "@/lib/utils";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function SessionDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      rawLog: true,
      riskCheck: true,
      emotionSummary: true,
      rewriteOptions: {
        orderBy: { sortOrder: "asc" },
      },
      selection: true,
      actionRecord: true,
      reviewRecord: true,
      events: {
        where: { name: "rewrite_generated" },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!session?.rawLog) {
    redirect("/");
  }

  if (session.riskCheck?.level === "high") {
    redirect(`/sessions/${session.id}/safety`);
  }

  const selectedOption = session.selection?.rewriteOptionId
    ? session.rewriteOptions.find((option) => option.id === session.selection?.rewriteOptionId)
    : undefined;
  const selectedContent = session.selection?.editedContent ?? selectedOption?.content;
  const rationale = parseRationale(session.events[0]?.payload);
  const step = getWorkspaceStep(session.status);
  const hasCopied = Boolean(session.actionRecord?.copiedAt);
  const hasSent = Boolean(session.actionRecord?.sentAt);

  return (
    <div className="page-motion mx-auto grid w-full max-w-3xl gap-5">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1.5">
            <p className="text-sm text-muted-foreground">{formatDateTime(session.updatedAt)}</p>
            <h1 className="text-2xl font-semibold leading-tight text-foreground sm:text-3xl">{sessionTitle(session)}</h1>
          </div>
          <Badge variant={session.reviewRecord ? "default" : "secondary"}>{statusLabels[session.status]}</Badge>
        </div>
        <Stepper current={step} />
      </div>

      <WorkflowSection number="1" title="我想说的话" description="这里保留原始语境，只用于帮你完成这一次开口。">
        <div className="grid gap-3">
          <p className="whitespace-pre-wrap rounded-md bg-secondary/42 p-4 text-sm leading-6 text-foreground">{session.rawLog.text}</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">场景：{labelFor(situationOptions, session.situationType ?? "other")}</Badge>
            <Badge variant="outline">对象：{labelFor(recipientOptions, session.recipientType ?? "other")}</Badge>
          </div>
        </div>
      </WorkflowSection>

      {session.emotionSummary ? (
        <WorkflowSection
          number="2"
          title="Melog 听懂了"
          description="先接住情绪，但不把这里变成长聊。目标还是生成一条能发给真人的话。"
          side={<AiLabel />}
          muted
        >
          <div className="grid gap-3">
            <InsightBlock title="我听懂的是">{session.emotionSummary.summary}</InsightBlock>
            <InsightBlock title="你可能真正想表达的是">{session.emotionSummary.userNeed}</InsightBlock>
            <InsightBlock title="先做一个小动作">{session.emotionSummary.gentleNext}</InsightBlock>
            {rationale ? (
              <details className="rounded-md bg-card/62 p-3 text-sm leading-6 text-muted-foreground">
                <summary className="cursor-pointer font-medium text-foreground">表达原则</summary>
                <p className="mt-2">{rationale}</p>
              </details>
            ) : null}
          </div>
        </WorkflowSection>
      ) : null}

      {session.rewriteOptions.length > 0 ? (
        <WorkflowSection
          number="3"
          title="可以这样发"
          description="三版都只是起点。选一版，再改成你的真实语气。"
          side={<RegenerateRewriteForm sessionId={session.id} />}
        >
          <RewriteChoice
            key={session.rewriteOptions.map((option) => option.id).join(":")}
            sessionId={session.id}
            selectedOptionId={session.selection?.rewriteOptionId}
            options={session.rewriteOptions.map((option) => ({
              id: option.id,
              tone: option.tone,
              title: option.title,
              content: option.content,
              suitableFor: option.suitableFor,
              rationale: option.rationale,
            }))}
          />
        </WorkflowSection>
      ) : null}

      {selectedContent ? (
        <WorkflowSection
          number="4"
          title="发送前确认"
          description={hasSent ? "你已经标记为发出。这里仍保留最终文案，方便复盘。" : "目标是离开 Melog，把这句话发给真人。"}
        >
          <ActionForm
            key={session.selection?.id ?? session.id}
            sessionId={session.id}
            initialContent={selectedContent}
            initialChannel={session.actionRecord?.channel}
            initialTargetLabel={session.actionRecord?.targetLabel}
            hasCopied={hasCopied}
            hasSent={hasSent}
          />
        </WorkflowSection>
      ) : null}

      {session.actionRecord || session.reviewRecord ? (
        <WorkflowSection number="5" title="说完了吗？" description="这里记录真实行动，而不是让 AI 替你发送。">
          <div className="grid gap-3 rounded-md bg-secondary/46 p-4 text-sm leading-6 text-muted-foreground sm:grid-cols-3">
            <ActionFact label="发给谁" value={session.actionRecord?.targetLabel || "未填写"} />
            <ActionFact label="复制" value={session.actionRecord?.copiedAt ? formatDateTime(session.actionRecord.copiedAt) : "未记录"} />
            <ActionFact label="已发送" value={session.actionRecord?.sentAt ? formatDateTime(session.actionRecord.sentAt) : "未记录"} />
          </div>
        </WorkflowSection>
      ) : null}

      {session.actionRecord || session.reviewRecord ? (
        <WorkflowSection number="6" title="复盘一下" description="只留下对下一次真实行动有用的信息。" id="review">
          <form action={submitReviewAction} className="grid gap-4">
            <input name="sessionId" type="hidden" value={session.id} />
            <Field label="对方反应 / 当前结果" htmlFor="result">
              <Textarea id="result" name="result" required defaultValue={session.reviewRecord?.result ?? ""} />
            </Field>
            <Field label="我现在感觉如何？" htmlFor="user-feeling">
              <Textarea id="user-feeling" name="userFeeling" required defaultValue={session.reviewRecord?.userFeeling ?? ""} />
            </Field>
            <Field label="下一步是什么？" htmlFor="next-step">
              <Textarea id="next-step" name="nextStep" required defaultValue={session.reviewRecord?.nextStep ?? ""} />
            </Field>
            <Button type="submit" size="lg" className="w-full sm:w-fit">
              保存复盘
            </Button>
          </form>

          {session.reviewRecord ? (
            <div className="grid gap-3 rounded-md bg-secondary/46 p-4 text-sm leading-6 text-muted-foreground">
              <p className="font-medium text-foreground">复盘卡</p>
              <p>{session.reviewRecord.aiSummary}</p>
              <p>{session.reviewRecord.nextStep}</p>
            </div>
          ) : null}
        </WorkflowSection>
      ) : null}
    </div>
  );
}

function WorkflowSection({
  number,
  title,
  description,
  side,
  children,
  muted,
  id,
}: {
  number: string;
  title: string;
  description: string;
  side?: ReactNode;
  children: ReactNode;
  muted?: boolean;
  id?: string;
}) {
  return (
    <section id={id} className={muted ? "grid gap-3 rounded-md bg-secondary/48 p-4 sm:p-5" : "grid gap-4 rounded-md bg-card/82 p-4 shadow-[0_16px_44px_-38px_rgba(32,40,35,0.46)] sm:p-5"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-sm bg-primary text-xs font-semibold text-primary-foreground">{number}</span>
            <h2 className="text-base font-semibold">{title}</h2>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">{description}</p>
        </div>
        {side}
      </div>
      {children}
    </section>
  );
}

function InsightBlock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid gap-1 rounded-md bg-card/62 p-3">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="text-sm leading-6 text-muted-foreground">{children}</p>
    </div>
  );
}

function ActionFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium text-foreground">{value}</p>
    </div>
  );
}

function parseRationale(payload?: string | null) {
  if (!payload) {
    return null;
  }

  try {
    const parsed = JSON.parse(payload) as { rationale?: string };
    return parsed.rationale ?? null;
  } catch {
    return null;
  }
}

function getWorkspaceStep(status: string) {
  if (status === "reviewed") {
    return 4;
  }

  if (status === "action_logged") {
    return 3;
  }

  if (status === "ready_to_send") {
    return 2;
  }

  if (status === "drafts_ready") {
    return 1;
  }

  return 0;
}

function labelFor<T extends string>(options: Array<{ value: T; label: string }>, value: T) {
  return options.find((option) => option.value === value)?.label ?? value;
}
