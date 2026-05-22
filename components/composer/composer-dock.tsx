"use client";

import { FormEvent, useState } from "react";
import { Wand2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VoiceButton } from "@/components/composer/voice-button";
import type { ComposerState } from "@/hooks/use-turn-submit";

export function ComposerDock({
  onSubmit,
  onVoicePress,
  voiceState,
  liveTranscript,
  disabled,
  initialText = "",
  value,
  onChange,
}: {
  onSubmit: (text: string) => Promise<void> | void;
  onVoicePress: () => void;
  voiceState: ComposerState;
  liveTranscript?: string;
  disabled?: boolean;
  initialText?: string;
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
        className="min-h-44 resize-none rounded-none border-0 border-b border-dashed border-[rgba(75,57,38,0.12)] bg-transparent px-0 py-0 text-[17px] leading-8 text-foreground shadow-none placeholder:text-[color:var(--text-soft)] focus-visible:ring-0"
        disabled={disabled}
        maxLength={4000}
        minLength={4}
        onChange={(event) => updateText(event.target.value)}
        placeholder="直接把原话放这里。例如：我想拒绝朋友借钱，但怕伤关系"
        value={text}
      />
      {voiceState === "listening" ? (
        <div className="speech-live-panel rounded-[var(--radius-control)] bg-[rgba(221,235,228,0.58)] px-3 py-2 text-sm leading-6 text-[color:var(--primary-deep)]" aria-live="polite">
          {liveTranscript ? `正在听：${liveTranscript}` : "正在听。说完点左下角停止。"}
        </div>
      ) : null}
      <div className="composer-actions flex items-center justify-between gap-3">
        <VoiceButton disabled={disabled} onPress={onVoicePress} state={voiceState} />
        <p className="text-left text-xs leading-5 text-muted-foreground">{text.trim().length > 0 ? `${text.trim().length}/4000` : "可以说得很乱，先把真实版本放进来。"}</p>
        <Button className="h-11 rounded-[var(--radius-control)] px-5" disabled={disabled || text.trim().length < 4} type="submit">
          <Wand2 className="h-4 w-4" />
          让 Melog 判断
        </Button>
      </div>
    </form>
  );
}
