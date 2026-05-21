import Link from "next/link";

import { deleteSessionAction } from "@/app/actions/session-actions";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { recipientOptions, situationOptions, statusLabels } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatDateTime, sessionTitle } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const sessions = await prisma.session.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      rawLog: true,
      riskCheck: true,
      emotionSummary: true,
      actionRecord: true,
      reviewRecord: true,
    },
  });

  return (
    <div className="page-motion mx-auto grid w-full max-w-3xl gap-5">
      <div className="flex items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">Archive</h1>
          <p className="text-sm leading-6 text-muted-foreground">这是你的私密记录。列表默认不展示 Raw Log 正文。</p>
        </div>
        <Button asChild size="sm">
          <Link href="/sessions/new">开始写一句话</Link>
        </Button>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>还没有历史</CardTitle>
            <CardDescription>完成一次整理后，这里会出现可继续的任务。</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-3">
          {sessions.map((session) => (
            <Card key={session.id} className="bg-card/82">
              <CardHeader className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="grid gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="leading-6">{sessionTitle(session)}</CardTitle>
                    <Badge variant={session.reviewRecord ? "default" : "secondary"}>{statusLabels[session.status]}</Badge>
                  </div>
                  <CardDescription>
                    {formatDateTime(session.updatedAt)} · 场景：{labelFor(situationOptions, session.situationType ?? "other")} · 对象：
                    {labelFor(recipientOptions, session.recipientType ?? "other")} · {session.actionRecord?.sentAt ? "已发送" : "未标记发送"} ·{" "}
                    {session.reviewRecord ? "已复盘" : "未复盘"}
                  </CardDescription>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                  <Button asChild variant="outline" size="sm">
                    <Link href={session.status === "risk_blocked" ? `/sessions/${session.id}/safety` : `/sessions/${session.id}`}>继续</Link>
                  </Button>
                  <form action={deleteSessionAction}>
                    <input name="sessionId" type="hidden" value={session.id} />
                    <SubmitButton type="submit" variant="ghost" size="sm" pendingText="删除中...">
                      删除
                    </SubmitButton>
                  </form>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function labelFor<T extends string>(options: Array<{ value: T; label: string }>, value: T) {
  return options.find((option) => option.value === value)?.label ?? value;
}
