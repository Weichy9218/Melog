"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ComposerDock } from "@/components/composer/composer-dock";
import { DraftResult } from "@/components/composer/draft-result";
import { useSpeechInput } from "@/hooks/use-speech-input";
import { useSpeechPlayer } from "@/hooks/use-speech-player";
import { useTurnSubmit } from "@/hooks/use-turn-submit";

export function OpeningComposer() {
  const speechInput = useSpeechInput();
  const turnSubmit = useTurnSubmit();
  const speechPlayer = useSpeechPlayer();
  const [copied, setCopied] = useState(false);
  const [inputText, setInputText] = useState("");
  const [inputMode, setInputMode] = useState<"text" | "speech">("text");
  const [editableDraft, setEditableDraft] = useState("");
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const composerState = useMemo(() => {
    if (speechInput.state === "listening") {
      return "listening";
    }

    if (speechPlayer.isSpeaking) {
      return "speaking";
    }

    return turnSubmit.state;
  }, [speechInput.state, speechPlayer.isSpeaking, turnSubmit.state]);

  const disabled = composerState === "drafting" || composerState === "speaking";
  const turn = turnSubmit.result;
  const result = turn?.result;
  const canAct = Boolean(editableDraft.trim() && !result?.safety.shouldBlock);

  async function handleVoicePress() {
    setSpeechNotice(null);
    setCopied(false);

    if (speechInput.isListening) {
      const transcript = await speechInput.stop();

      if (transcript) {
        setInputText(transcript);
        setInputMode("speech");
        setSpeechNotice("我先听成了这句，可以直接改一下再整理。");
      } else {
        setSpeechNotice("刚刚没听清，可以直接打字。");
      }

      return;
    }

    const started = await speechInput.start();

    if (!started) {
      setSpeechNotice(speechInput.error ?? "当前浏览器语音不可用，可以直接打字。");
    }
  }

  async function handleSubmit(text: string) {
    setCopied(false);
    const nextTurn = await turnSubmit.submitTurn({
      inputMode,
      text,
    });

    if (nextTurn) {
      setEditableDraft(nextTurn.result.draft.text);
      setInputMode("text");
    }
  }

  async function handleRevise(instruction: string) {
    if (!turn) {
      return;
    }

    setCopied(false);
    speechPlayer.stop();

    const nextTurn = await turnSubmit.submitTurn({
      inputMode: "text",
      text: instruction,
      sessionId: turn.sessionId,
      previousTurnId: turn.turnId,
      currentDraftText: editableDraft || turn.result.draft.text,
    });

    if (nextTurn) {
      setEditableDraft(nextTurn.result.draft.text);
      setInputMode("text");
    }
  }

  async function handleCopy() {
    const draftText = editableDraft.trim();

    if (!draftText) {
      return;
    }

    const copiedToClipboard = await copyToClipboard(draftText);

    if (!copiedToClipboard) {
      return;
    }

    await turnSubmit.recordCopy({ editedText: draftText });
    setCopied(true);
  }

  function handleRetry() {
    setCopied(false);
    speechPlayer.stop();
    speechInput.reset();
    turnSubmit.reset();
    setInputText("");
    setInputMode("text");
    setEditableDraft("");
    setSpeechNotice(null);
  }

  return (
    <div className="one-draft-composer page-motion mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-6">
      <header className="flex items-center justify-between gap-3 py-1">
        <Link className="text-lg font-semibold tracking-normal text-foreground" href="/">
          Melog
        </Link>
        <Link className="rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-[rgba(255,253,249,0.72)] hover:text-foreground" href="/archive">
          历史
        </Link>
      </header>

      {turn === null ? (
        <section className="start-mode grid gap-5 py-5 sm:py-8">
          <div className="opening-copy grid gap-3 text-left">
            <p className="text-sm font-medium text-[color:var(--primary-deep)]">说给 Melog，发给真人</p>
            <h1 className="max-w-[13ch] text-[32px] font-semibold leading-[1.08] tracking-normal text-foreground sm:text-[38px]">
              今天想把哪句话说出口？
            </h1>
            <p className="max-w-[25rem] text-base leading-7 text-muted-foreground">
              可以说得很乱。我会帮你判断这句话该怎么递出去，再整理成一条能发给真人的话。
            </p>
          </div>

          <div className="voice-input-panel grid gap-4 text-left">
            <ComposerDock
              disabled={disabled}
              liveTranscript={speechInput.liveTranscript}
              onChange={setInputText}
              onSubmit={handleSubmit}
              onVoicePress={handleVoicePress}
              value={inputText}
              voiceState={composerState}
            />
          </div>

          {composerState === "drafting" ? <p className="status-line text-sm leading-6 text-muted-foreground">我在判断递法、语气和该删掉的解释。</p> : null}
          {speechNotice ? <p className="status-line text-sm leading-6 text-muted-foreground">{speechNotice}</p> : null}
          {turnSubmit.error ? <p className="status-line text-sm leading-6 text-muted-foreground">{turnSubmit.error}</p> : null}
        </section>
      ) : (
        <DraftResult
          canAct={canAct}
          copied={copied}
          draftText={editableDraft}
          onCopy={handleCopy}
          onDraftChange={(text) => {
            setEditableDraft(text);
            setCopied(false);
          }}
          onListen={() => speechPlayer.speak(editableDraft)}
          onRevise={handleRevise}
          onRetry={handleRetry}
          state={composerState}
          turn={turn}
        />
      )}
    </div>
  );
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "true");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();

    try {
      return document.execCommand("copy");
    } finally {
      document.body.removeChild(textarea);
    }
  }
}
