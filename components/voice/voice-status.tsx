"use client";

import type { ComposerState } from "@/hooks/use-voice-turn";

export const statusCopy: Record<ComposerState, string> = {
  idle: "直接说给我听。",
  permission_needed: "需要麦克风权限，也可以打字。",
  listening: "我在听。说完再点一下停止。",
  uploading: "我听到了，正在上传。",
  thinking: "正在帮你抓重点和分寸。",
  speaking: "我先轻轻说一下。",
  done: "这句话可以发出去了。",
  blocked: "这件事需要更安全的支持。",
  error: "刚刚没听清，可以再说一次。",
};

export function VoiceStatus({ state, detail }: { state: ComposerState; detail?: string | null }) {
  return (
    <div className="grid gap-1 text-center" aria-live="polite">
      <p className="text-base font-medium text-foreground">{statusCopy[state]}</p>
      {detail ? <p className="mx-auto max-w-[23rem] text-sm leading-6 text-muted-foreground">{detail}</p> : null}
    </div>
  );
}
