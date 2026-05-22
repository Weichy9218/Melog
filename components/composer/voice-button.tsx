"use client";

import { Mic, Pause } from "lucide-react";

import type { ComposerState } from "@/hooks/use-turn-submit";
import { cn } from "@/lib/utils";

type VoiceButtonProps = {
  state: ComposerState;
  onPress: () => void;
  disabled?: boolean;
};

const buttonCopy: Partial<Record<ComposerState, string>> = {
  idle: "说",
  listening: "停",
  drafting: "判",
  speaking: "听",
  done: "说",
  blocked: "停",
  error: "再试",
};

export function VoiceButton({ state, onPress, disabled }: VoiceButtonProps) {
  const isActive = state === "listening" || state === "drafting" || state === "speaking";

  return (
    <button
      aria-label={state === "listening" ? "停止语音输入" : "开始语音输入"}
      className={cn(
        "voice-button melog-focus relative grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-control)] text-primary-foreground transition-[transform,filter,opacity] duration-300 active:scale-[0.98]",
        isActive && "voice-button-active",
      )}
      disabled={disabled}
      onClick={onPress}
      type="button"
    >
      <span className="relative z-10 grid place-items-center gap-0.5">
        {state === "listening" ? <Pause className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        <span className="text-[10px] font-medium leading-none">{buttonCopy[state] ?? "说"}</span>
      </span>
    </button>
  );
}
