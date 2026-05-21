"use client";

import { Check } from "lucide-react";
import { useMemo, useState } from "react";

import { selectRewriteAction } from "@/app/actions/session-actions";
import { AiLabel } from "@/components/ai-label";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { toneLabels } from "@/lib/constants";
import { cn } from "@/lib/utils";

type RewriteOptionView = {
  id: string;
  tone: "light" | "formal" | "sincere";
  title: string;
  content: string;
  suitableFor?: string | null;
  rationale?: string | null;
};

export function RewriteChoice({
  sessionId,
  options,
  selectedOptionId,
}: {
  sessionId: string;
  options: RewriteOptionView[];
  selectedOptionId?: string | null;
}) {
  const initialId = selectedOptionId ?? options[0]?.id ?? "";
  const [selectedId, setSelectedId] = useState(initialId);
  const [drafts, setDrafts] = useState(() => Object.fromEntries(options.map((option) => [option.id, option.content])));
  const selected = useMemo(() => options.find((option) => option.id === selectedId) ?? options[0], [options, selectedId]);

  if (!selected) {
    return null;
  }

  return (
    <form action={selectRewriteAction} className="grid gap-4" id="rewrite">
      <input name="sessionId" type="hidden" value={sessionId} />
      <input name="rewriteId" type="hidden" value={selected.id} />
      <input name="content" type="hidden" value={drafts[selected.id]} />

      <div className="grid gap-3 sm:grid-cols-3">
        {options.map((option) => {
          const isSelected = option.id === selected.id;

          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              className={cn(
                "melog-focus grid min-h-[9rem] content-start gap-2 rounded-md border bg-card/76 p-4 text-left transition-[background-color,border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-card",
                isSelected && "border-primary bg-card shadow-[0_16px_34px_-28px_rgba(40,70,61,0.72)]",
              )}
              onClick={() => setSelectedId(option.id)}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-foreground">{option.title || toneLabels[option.tone]}</span>
                {isSelected ? (
                  <span className="grid h-5 w-5 place-items-center rounded-sm bg-primary text-primary-foreground">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                ) : null}
              </span>
              <span className="text-xs leading-5 text-muted-foreground">{option.suitableFor}</span>
              <span className="text-xs leading-5 text-muted-foreground">{option.rationale}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 rounded-md bg-card/78 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">{selected.title || toneLabels[selected.tone]}</label>
            <AiLabel />
          </div>
          <p className="text-xs text-muted-foreground">AI 已整理，请确认符合你的真实意思后再发送。</p>
        </div>
        <Textarea
          aria-label="编辑选中文案"
          className="min-h-56 border-transparent bg-transparent px-0 text-base leading-7 shadow-none hover:border-transparent focus-visible:ring-offset-card"
          value={drafts[selected.id]}
          onChange={(event) =>
            setDrafts((current) => ({
              ...current,
              [selected.id]: event.target.value,
            }))
          }
        />
      </div>

      <SubmitButton type="submit" size="lg" pendingText="正在保存..." className="w-full sm:w-fit">
        选择这个
      </SubmitButton>
    </form>
  );
}
