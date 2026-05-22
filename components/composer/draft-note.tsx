"use client";

import { ChangeEvent } from "react";

import { Textarea } from "@/components/ui/textarea";

export function DraftNote({
  title,
  text,
  onTextChange,
  microcopy,
}: {
  title: string;
  text: string;
  onTextChange?: (text: string) => void;
  microcopy?: string;
}) {
  return (
    <section className="draft-note grid gap-4">
      <div className="grid gap-1">
        <p className="text-sm font-medium text-muted-foreground">Melog 选好的这一条</p>
        <h1 className="text-[22px] font-semibold leading-tight text-foreground">{title}</h1>
      </div>
      <Textarea
        aria-label="可发送草稿"
        className="draft-editor min-h-72 resize-y border-transparent bg-transparent p-0 text-[17px] leading-[1.85] text-foreground shadow-none focus-visible:ring-0 sm:text-lg"
        maxLength={1600}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onTextChange?.(event.target.value)}
        value={text}
      />
      {microcopy ? <p className="text-sm leading-6 text-muted-foreground">{microcopy}</p> : null}
    </section>
  );
}
