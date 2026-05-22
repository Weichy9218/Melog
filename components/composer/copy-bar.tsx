"use client";

import { Check, Copy, RotateCcw, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CopyBar({
  canAct,
  copied,
  onCopy,
  onListen,
  onRetry,
}: {
  canAct: boolean;
  copied: boolean;
  onCopy: () => void;
  onListen: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="copy-bar grid grid-cols-[1fr_auto_auto] items-center gap-2 rounded-[var(--radius-control)] bg-[rgba(255,253,249,0.78)] p-2 shadow-[0_18px_58px_-42px_rgba(65,47,31,0.45)] backdrop-blur-md">
      <Button className="h-11 rounded-[var(--radius-control)]" disabled={!canAct} onClick={onCopy} type="button">
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? "已复制" : "复制发给真人"}
      </Button>
      <Button aria-label="听一遍" className="h-11 w-11 rounded-[var(--radius-control)]" disabled={!canAct} onClick={onListen} size="icon" type="button" variant="outline">
        <Volume2 className="h-4 w-4" />
      </Button>
      <Button aria-label="重新开始" className="h-11 w-11 rounded-[var(--radius-control)]" onClick={onRetry} size="icon" type="button" variant="outline">
        <RotateCcw className="h-4 w-4" />
      </Button>
    </div>
  );
}
