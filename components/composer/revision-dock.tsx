"use client";

import { FormEvent, useState } from "react";
import { ChevronDown, Wand2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const quickInstructions = ["更柔和一点", "更直接一点", "短一点", "更像我一点", "加一句原因"];

export function RevisionDock({
  disabled,
  onOpenChange,
  onSubmit,
  open,
}: {
  disabled?: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (instruction: string) => Promise<void> | void;
  open: boolean;
}) {
  const [instruction, setInstruction] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = instruction.trim();

    if (!trimmed || disabled) {
      return;
    }

    await onSubmit(trimmed);
    setInstruction("");
  }

  async function submitQuickInstruction(nextInstruction: string) {
    if (disabled) {
      return;
    }

    setInstruction("");
    await onSubmit(nextInstruction);
  }

  return (
    <details className="revision-dock group" aria-label="继续调整这条" onToggle={(event) => onOpenChange(event.currentTarget.open)} open={open}>
      <summary className="melog-focus flex cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--radius-control)] text-sm font-semibold text-foreground">
        <span>{disabled ? "已准备好发送" : "需要微调再打开"}</span>
        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
      </summary>

      <div className="mt-4 grid gap-3">
        <p className="text-sm leading-6 text-muted-foreground">只改当前这条要发出去的话，不展开成聊天。</p>

        <div className="flex flex-wrap gap-2">
          {quickInstructions.map((item) => (
            <Button
              className="h-9 rounded-[var(--radius-control)] px-3 text-xs"
              disabled={disabled}
              key={item}
              onClick={() => submitQuickInstruction(item)}
              type="button"
              variant="outline"
            >
              {item}
            </Button>
          ))}
        </div>

        <form className="grid gap-2" onSubmit={handleSubmit}>
          <Textarea
            aria-label="修改要求"
            className="min-h-20 resize-none border-[rgba(75,57,38,0.10)] bg-[rgba(255,253,249,0.58)] text-[15px] leading-7 shadow-none"
            disabled={disabled}
            maxLength={500}
            onChange={(event) => setInstruction(event.target.value)}
            placeholder="比如：别这么客气，但保留拒绝；或者加一句为什么现在帮不了。"
            value={instruction}
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs leading-5 text-muted-foreground">{instruction.trim().length > 0 ? `${instruction.trim().length}/500` : "这不是聊天，是对当前 draft 的修改指令。"}</p>
            <Button className="h-10 rounded-[var(--radius-control)] px-4" disabled={disabled || instruction.trim().length < 2} type="submit">
              <Wand2 className="h-4 w-4" />
              生成下一版
            </Button>
          </div>
        </form>
      </div>
    </details>
  );
}
