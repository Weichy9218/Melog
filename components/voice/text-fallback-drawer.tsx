"use client";

import { useState } from "react";

import { TextFallback } from "@/components/voice/text-fallback";

export function TextFallbackDrawer({
  onSubmit,
  disabled,
  forceOpen,
  detail,
  initialText,
  actionLabel = "不方便说？用文字写一句",
}: {
  onSubmit: (text: string) => Promise<void> | void;
  disabled?: boolean;
  forceOpen?: boolean;
  detail?: string | null;
  initialText?: string;
  actionLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const shouldShowForm = open || forceOpen;

  return (
    <div className="grid gap-3">
      {!shouldShowForm ? (
        <button
          className="melog-focus mx-auto rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-[rgba(255,252,247,0.72)] hover:text-foreground"
          disabled={disabled}
          onClick={() => setOpen(true)}
          type="button"
        >
          {actionLabel}
        </button>
      ) : null}
      {detail && shouldShowForm ? <p className="text-center text-sm leading-6 text-muted-foreground">{detail}</p> : null}
      {shouldShowForm ? <TextFallback compact disabled={disabled} initialText={initialText} onSubmit={onSubmit} /> : null}
    </div>
  );
}
