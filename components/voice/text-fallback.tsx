"use client";

import { FormEvent, useState } from "react";
import { SendHorizonal, Wand2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function TextFallback({
  onSubmit,
  disabled,
  initialText = "",
  compact = false,
  value,
  onChange,
}: {
  onSubmit: (text: string) => Promise<void> | void;
  disabled?: boolean;
  initialText?: string;
  compact?: boolean;
  value?: string;
  onChange?: (text: string) => void;
}) {
  const [internalText, setInternalText] = useState(initialText);
  const text = value ?? internalText;

  function updateText(nextText: string) {
    onChange?.(nextText);

    if (value === undefined) {
      setInternalText(nextText);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();

    if (!trimmed || disabled) {
      return;
    }

    await onSubmit(trimmed);
  }

  return (
    <form className="input-dock grid gap-3" onSubmit={handleSubmit}>
      <Textarea
        aria-label="文字输入"
        className="min-h-28 resize-none rounded-[var(--radius-control)] border-transparent bg-[rgba(255,253,249,0.78)] px-4 py-3 text-base leading-7 shadow-none"
        disabled={disabled}
        maxLength={4000}
        minLength={4}
        onChange={(event) => updateText(event.target.value)}
        placeholder={compact ? "这里会放刚刚听到的话，也可以直接修改。" : "说不方便的时候，也可以直接写：我喜欢我的学姐，感谢她带我写论文，我想表白。"}
        value={text}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-left text-xs leading-5 text-muted-foreground">{text.trim().length > 0 ? `${text.trim().length}/4000` : "不用写完整，先把真实版本放进来。"}</p>
        <Button className="h-11 rounded-full px-5" disabled={disabled || text.trim().length < 4} type="submit">
          {compact ? <SendHorizonal className="h-4 w-4" /> : <Wand2 className="h-4 w-4" />}
          帮我抓重点
        </Button>
      </div>
    </form>
  );
}
