"use client";

import { Mic, Pause, MessageCircleMore } from "lucide-react";

import type { ComposerState } from "@/hooks/use-voice-turn";
import { cn } from "@/lib/utils";

type VoiceOrbProps = {
  state: ComposerState;
  onPress: () => void;
  disabled?: boolean;
  compact?: boolean;
};

const orbCopy: Record<ComposerState, string> = {
  idle: "开始说",
  permission_needed: "打字",
  listening: "停止",
  uploading: "上传",
  thinking: "整理",
  speaking: "播放",
  done: "再说",
  blocked: "暂停",
  error: "重试",
};

export function VoiceOrb({ state, onPress, disabled, compact }: VoiceOrbProps) {
  const isActive = state === "listening" || state === "thinking" || state === "uploading" || state === "speaking";
  const isDone = state === "done";
  const isBlocked = state === "blocked";

  return (
    <button
      aria-label={state === "listening" ? "停止录音" : "开始录音"}
      className={cn(
        "voice-orb melog-focus relative mx-auto grid h-44 w-44 place-items-center rounded-full text-primary-foreground transition-[transform,filter,opacity] duration-300 active:scale-[0.98] sm:h-52 sm:w-52",
        compact && "h-32 w-32 sm:h-36 sm:w-36",
        isActive && "voice-orb-active",
        isDone && "voice-orb-done",
        isBlocked && "voice-orb-blocked",
      )}
      disabled={disabled}
      onClick={onPress}
      type="button"
    >
      <span className="voice-orb-ring voice-orb-ring-one" />
      <span className="voice-orb-ring voice-orb-ring-two" />
      <span className="relative z-10 grid h-[68%] w-[68%] place-items-center rounded-full bg-[rgba(255,253,249,0.38)] shadow-[inset_0_1px_18px_rgba(255,255,255,0.36)] backdrop-blur-sm">
        {state === "done" || state === "error" ? (
          <MessageCircleMore className={cn("h-9 w-9", compact && "h-7 w-7")} />
        ) : state === "listening" ? (
          <Pause className={cn("h-9 w-9", compact && "h-7 w-7")} />
        ) : (
          <Mic className={cn("h-10 w-10", compact && "h-8 w-8")} />
        )}
        <span className={cn("mt-2 text-sm font-medium", compact && "text-xs")}>{orbCopy[state]}</span>
      </span>
    </button>
  );
}
