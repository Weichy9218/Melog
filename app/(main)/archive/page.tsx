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
      turns: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const turnSessions = sessions.filter((session) => session.turns.length > 0);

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
        <Button asChild className="rounded-[var(--radius-control)]" size="sm">
          <Link href="/">再说一句</Link>
        </Button>
      </header>

      {turnSessions.length === 0 ? (
        <Card className="border-transparent bg-[rgba(255,253,249,0.72)]">
          <CardHeader>
            <CardTitle>还没有历史</CardTitle>
            <CardDescription>完成一次整理后，这里会出现一张很轻的记录。</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-3">
          {turnSessions.map((session) => {
            const turn = session.turns[0];

            return (
              <Link key={session.id} className="group block" href={`/archive/${turn.id}`}>
                <Card className="border-transparent bg-[rgba(255,253,249,0.78)] transition-[background,transform,box-shadow] duration-200 group-hover:-translate-y-0.5 group-hover:bg-[rgba(255,253,249,0.94)] group-hover:shadow-[0_22px_60px_-42px_rgba(65,47,31,0.5)]">
                  <CardHeader className="grid gap-2">
                    <div className="grid gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="leading-6">{session.title ?? turn.draftTitle ?? "一次想说出口的话"}</CardTitle>
                        <Badge variant={turn.safetyMode === "blocked" ? "outline" : turn.copiedAt ? "default" : "secondary"}>
                          {turn.safetyMode === "blocked" ? "安全提示" : turn.copiedAt ? "已复制" : "未复制"}
                        </Badge>
                      </div>
                      <CardDescription>
                        {formatDateTime(turn.createdAt)} · {turn.targetPerson ?? turn.relationshipType ?? "关系未命名"} ·{" "}
                        {getDeliveryLabel(turn.safetyMode, turn.deliveryMove)}
                      </CardDescription>
                    </div>
                    <p className="text-sm font-medium text-[color:var(--primary-deep)] opacity-0 transition-opacity group-hover:opacity-100">查看这次整理</p>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getDeliveryLabel(safetyMode: string, deliveryMove: string | null) {
  if (safetyMode === "blocked") {
    return "安全提示";
  }

  if (safetyMode === "careful") {
    return "谨慎表达";
  }

  const labels: Record<string, string> = {
    ask_for_meeting: "先约沟通",
    direct_message: "直接表达",
    safety_support: "现实支持",
    set_boundary: "边界优先",
    soft_opening: "先开口",
  };

  return deliveryMove ? labels[deliveryMove] ?? "已整理" : "已整理";
}
