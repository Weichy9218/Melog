import { ArrowRight, LockKeyhole } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { recipientOptions, situationOptions, statusLabels } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { formatDateTime, sessionTitle } from "@/lib/utils";

export const dynamic = "force-dynamic";

const quickScenes = [
  "ask_advice",
  "explain_delay",
  "apologize",
  "decline",
  "social_icebreak",
  "ask_meetup",
  "team_communication",
] as const;

export default async function HomePage() {
  const sessions = await prisma.session.findMany({
    take: 3,
    orderBy: { updatedAt: "desc" },
    include: {
      rawLog: true,
      riskCheck: true,
      emotionSummary: true,
      selection: true,
      actionRecord: true,
      reviewRecord: true,
    },
  });
  const latestSession = sessions.find((session) => !session.reviewRecord && session.status !== "risk_blocked") ?? sessions[0];

  return (
    <div className="page-motion mx-auto grid w-full max-w-3xl gap-7">
      <section className="grid min-h-[58vh] content-center gap-7 rounded-md bg-card/78 px-5 py-10 shadow-[0_18px_54px_-40px_rgba(32,40,35,0.48)] sm:px-8">
        <div className="grid gap-4">
          <Badge variant="outline" className="w-fit">
            说给真人
          </Badge>
          <h1 className="max-w-[12ch] text-4xl font-semibold leading-[1.02] tracking-normal text-foreground sm:text-5xl">
            今天有什么话卡住了吗？
          </h1>
          <p className="max-w-[34rem] text-base leading-7 text-muted-foreground sm:text-lg">
            不用说得很完整。把它先说给 Melog，我帮你整理成能发给真人的话。
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button asChild size="lg" className="w-full sm:w-fit">
            <Link href="/sessions/new">
              开始写一句话
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          {latestSession ? (
            <Button asChild size="lg" variant="outline" className="w-full sm:w-fit">
              <Link href={latestSession.status === "risk_blocked" ? `/sessions/${latestSession.id}/safety` : `/sessions/${latestSession.id}`}>
                继续上次
              </Link>
            </Button>
          ) : null}
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-medium text-foreground">快捷场景</p>
          <div className="flex flex-wrap gap-2">
            {quickScenes.map((scene) => (
              <Link
                key={scene}
                className="melog-focus rounded-md bg-secondary/70 px-3 py-2 text-sm text-secondary-foreground transition-colors hover:bg-secondary"
                href={`/sessions/new?situation=${scene}`}
              >
                {labelFor(situationOptions, scene)}
              </Link>
            ))}
          </div>
        </div>

        <p className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
          Melog 会帮你整理成能发给真人的话，但不会替你发送。
        </p>
      </section>

      <section className="grid gap-3">
        <div className="flex items-end justify-between gap-4">
          <div className="grid gap-1">
            <h2 className="text-base font-semibold">最近任务</h2>
            <p className="text-sm text-muted-foreground">只显示状态，不展示敏感正文。</p>
          </div>
          <Link className="text-sm text-muted-foreground transition-colors hover:text-foreground" href="/archive">
            查看全部
          </Link>
        </div>
        {sessions.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>还没有任务</CardTitle>
              <CardDescription>先从一句发不出去的话开始。</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-3">
            {sessions.map((session) => (
              <Link key={session.id} href={session.status === "risk_blocked" ? `/sessions/${session.id}/safety` : `/sessions/${session.id}`}>
                <Card className="group transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-card">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle className="leading-6">{sessionTitle(session)}</CardTitle>
                      <Badge variant={session.reviewRecord ? "default" : "secondary"}>{statusLabels[session.status]}</Badge>
                    </div>
                    <CardDescription>
                      {labelFor(situationOptions, session.situationType ?? "other")} · {labelFor(recipientOptions, session.recipientType ?? "other")} ·{" "}
                      {formatDateTime(session.updatedAt)}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function labelFor<T extends string>(options: Array<{ value: T; label: string }>, value: T) {
  return options.find((option) => option.value === value)?.label ?? value;
}
