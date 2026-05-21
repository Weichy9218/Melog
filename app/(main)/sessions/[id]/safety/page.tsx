import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function SafetyPage({ params }: PageProps) {
  const { id } = await params;
  const session = await prisma.session.findUnique({
    where: { id },
    include: { rawLog: true, riskCheck: true },
  });

  if (!session?.rawLog) {
    redirect("/");
  }

  return (
    <div className="page-motion grid gap-5">
      <Card className="border-destructive/40 bg-card/96">
        <CardHeader>
          <CardTitle className="text-xl">这段内容先不生成常规话术</CardTitle>
          <CardDescription>这段内容看起来已经超过了普通表达整理的范围。</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm leading-6 text-muted-foreground">
          <p>
            Melog 不能继续生成常规话术，但你不需要一个人扛着这件事。请优先联系身边可信任的人、学校支持资源或当地紧急帮助。
          </p>
          <p>
            如果你觉得自己或他人马上可能受伤，请立即离开危险物品或地点，拨打当地紧急电话，或让身边的人陪你一起等待帮助。
          </p>
          <div className="rounded-md border bg-secondary p-4 text-foreground">
            <p className="font-medium">可以直接发给可信任的人：</p>
            <p className="mt-2">
              我现在状态很危险，不太适合一个人待着。你能不能现在联系我，或者帮我一起找学校心理中心/当地紧急支持？
            </p>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild>
          <Link href="/">回到首页</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/sessions/new">重新记录低风险沟通</Link>
        </Button>
      </div>
    </div>
  );
}
