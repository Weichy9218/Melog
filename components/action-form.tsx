"use client";

import { Check, Copy, Save, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { markSentAction, recordCopyAction, saveForLaterAction, updateSelectedDraftAction } from "@/app/actions/session-actions";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { channelOptions } from "@/lib/constants";

export function ActionForm({
  sessionId,
  initialContent,
  initialChannel,
  initialTargetLabel,
  hasCopied,
  hasSent,
}: {
  sessionId: string;
  initialContent: string;
  initialChannel?: string | null;
  initialTargetLabel?: string | null;
  hasCopied?: boolean;
  hasSent?: boolean;
}) {
  const [editedContent, setEditedContent] = useState(initialContent);
  const [channel, setChannel] = useState(initialChannel ?? "wechat");
  const [targetLabel, setTargetLabel] = useState(initialTargetLabel ?? "");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function persist(action: "copy" | "sent" | "save") {
    const trimmedContent = editedContent.trim();
    setError("");
    setNotice("");

    if (!trimmedContent) {
      setError("文案不能为空。先留下一句能发出去的话。");
      return;
    }

    startTransition(async () => {
      try {
        await updateSelectedDraftAction(sessionId, trimmedContent);

        const payload = {
          sessionId,
          channel,
          targetLabel: targetLabel.trim() || undefined,
        };

        if (action === "copy") {
          await navigator.clipboard.writeText(trimmedContent);
          await recordCopyAction(payload);
          setNotice("已复制到剪贴板。现在可以离开 Melog，发给真人。");
        }

        if (action === "sent") {
          await markSentAction(payload);
          setNotice("已记录为发出。可以做一次简短复盘。");
        }

        if (action === "save") {
          await saveForLaterAction(payload);
          setNotice("已保存。等你准备好时再发送。");
        }

        router.refresh();
      } catch {
        setError(action === "copy" ? "复制或记录失败。可以先手动复制，再重试记录。" : "保存行动记录失败，请稍后再试。");
      }
    });
  }

  return (
    <div className="grid gap-4" id="send">
      <div className="grid gap-2 rounded-md bg-card/78 p-3 sm:p-4">
        <Field label="最终文案" htmlFor="final-content" hint="可以继续改，最终以这里为准。">
          <Textarea
            id="final-content"
            className="min-h-56 border-transparent bg-transparent px-0 text-base leading-7 shadow-none hover:border-transparent focus-visible:ring-offset-card"
            value={editedContent}
            onChange={(event) => setEditedContent(event.target.value)}
          />
        </Field>
        <p className="text-xs leading-5 text-muted-foreground">AI 已帮你整理，请确认符合你的真实意思后再发送。</p>
      </div>

      <div className="grid gap-4 rounded-md bg-secondary/50 p-3 sm:grid-cols-2">
        <Field label="发送渠道" htmlFor="action-channel">
          <Select id="action-channel" value={channel} onChange={(event) => setChannel(event.target.value)}>
            {channelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="发给谁" htmlFor="target-label" hint="例如：HCI 学姐 / 导师 / 外校同学">
          <Input id="target-label" value={targetLabel} onChange={(event) => setTargetLabel(event.target.value)} />
        </Field>
      </div>

      {notice ? <p className="rounded-md border bg-secondary px-3 py-2 text-sm text-secondary-foreground">{notice}</p> : null}
      {error ? (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-3 z-10 grid gap-2 rounded-md bg-background/90 p-2 shadow-[0_18px_44px_-30px_rgba(32,40,35,0.62)] backdrop-blur sm:grid-cols-3">
        <Button disabled={isPending} type="button" variant={hasCopied ? "secondary" : "outline"} onClick={() => persist("copy")}>
          {hasCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          复制这段话
        </Button>
        <Button disabled={isPending} type="button" variant="secondary" onClick={() => persist("save")}>
          <Save className="h-4 w-4" />
          先保存
        </Button>
        <Button disabled={isPending} type="button" onClick={() => persist("sent")}>
          {hasSent ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          我已经发出去了
        </Button>
      </div>
    </div>
  );
}
