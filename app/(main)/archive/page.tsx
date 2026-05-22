import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const sessions = await prisma.session.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      voiceTurns: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const voiceSessions = sessions.filter((session) => session.voiceTurns.length > 0);

  return (
    <div className="page-motion mx-auto grid w-full max-w-[640px] gap-5">
      <header className="flex items-end justify-between gap-4 py-1">
        <div className="grid gap-1">
          <Link className="text-sm text-muted-foreground transition-colors hover:text-foreground" href="/">
            Melog
          </Link>
          <h1 className="text-2xl font-semibold">历史</h1>
          <p className="text-sm leading-6 text-muted-foreground">这里只显示标题、时间、情绪和复制状态，不展示完整原话。</p>
        </div>
        <Button asChild className="rounded-full" size="sm">
          <Link href="/">再说一句</Link>
        </Button>
      </header>

      {voiceSessions.length === 0 ? (
        <Card className="border-transparent bg-[rgba(255,253,249,0.72)]">
          <CardHeader>
            <CardTitle>还没有历史</CardTitle>
            <CardDescription>完成一次整理后，这里会出现一张很轻的记录。</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-3">
          {voiceSessions.map((session) => {
            const turn = session.voiceTurns[0];

            return (
              <Card key={session.id} className="border-transparent bg-[rgba(255,253,249,0.78)]">
                <CardHeader className="grid gap-2">
                  <div className="grid gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="leading-6">{session.title ?? turn.sendableTitle ?? "一次想说出口的话"}</CardTitle>
                      <Badge variant={turn.safetyMode === "blocked" ? "outline" : turn.copiedAt ? "default" : "secondary"}>
                        {turn.safetyMode === "blocked" ? "安全提示" : turn.copiedAt ? "已复制" : "未复制"}
                      </Badge>
                    </div>
                    <CardDescription>
                      {formatDateTime(turn.createdAt)} · {turn.safetyMode === "careful" ? "谨慎表达" : turn.emotionPrimary ?? "情绪未命名"} ·{" "}
                      {turn.firstMove ?? turn.intent ?? "unknown"}
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
