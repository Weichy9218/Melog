"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { BottomActions } from "@/components/voice/bottom-actions";
import { NextStepNote } from "@/components/voice/next-step-note";
import { ResultNote } from "@/components/voice/result-note";
import { SafetySheet } from "@/components/voice/safety-sheet";
import { SendableNote } from "@/components/voice/sendable-note";
import { TextFallback } from "@/components/voice/text-fallback";
import { TranscriptDisclosure } from "@/components/voice/transcript-disclosure";
import { VoiceOrb } from "@/components/voice/voice-orb";
import { VoiceStatus } from "@/components/voice/voice-status";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { useRecorder } from "@/hooks/use-recorder";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useVoiceTurn, type ComposerState, type VoiceTurnResult } from "@/hooks/use-voice-turn";
import { cn } from "@/lib/utils";

export function VoiceNoteComposer() {
  const recorder = useRecorder();
  const speechRecognition = useSpeechRecognition();
  const voiceTurn = useVoiceTurn();
  const audioPlayer = useAudioPlayer();
  const [copied, setCopied] = useState(false);
  const [heardText, setHeardText] = useState("");
  const [editableSendable, setEditableSendable] = useState("");

  const composerState = useMemo(() => {
    if (speechRecognition.state === "listening" || recorder.state === "listening") {
      return "listening";
    }

    if ((speechRecognition.state === "unsupported" || speechRecognition.state === "error" || recorder.state === "permission_needed") && voiceTurn.state === "idle") {
      return "permission_needed";
    }

    if (audioPlayer.isSpeaking) {
      return "speaking";
    }

    return voiceTurn.state;
  }, [audioPlayer.isSpeaking, recorder.state, speechRecognition.state, voiceTurn.state]);

  async function handleOrbPress() {
    setCopied(false);

    if (speechRecognition.isListening) {
      const transcript = await speechRecognition.stop();

      if (transcript) {
        setHeardText(transcript);
      } else {
        voiceTurn.setState("permission_needed");
      }

      return;
    }

    if (recorder.isListening) {
      const audio = await recorder.stop();
      const nextResult = audio ? await voiceTurn.submitTurn({ mode: "voice", audio }) : null;

      if (nextResult && !nextResult.safety.shouldBlock) {
        audioPlayer.speak(nextResult.voiceReplyText);
      }

      return;
    }

    if (voiceTurn.state === "done" || voiceTurn.state === "blocked" || voiceTurn.state === "error") {
      handleRetry();
      return;
    }

    const speechStarted = await speechRecognition.start();

    if (speechStarted) {
      return;
    }

    const started = await recorder.start();

    if (!started) {
      voiceTurn.setState("permission_needed");
    }
  }

  async function handleTextSubmit(text: string) {
    setCopied(false);
    const nextResult = await voiceTurn.submitTurn({ mode: "text", text });

    if (nextResult && !nextResult.safety.shouldBlock) {
      setEditableSendable(nextResult.sendableText);
      audioPlayer.speak(nextResult.voiceReplyText);
    }
  }

  async function handleCopy() {
    const sendableText = editableSendable.trim() || voiceTurn.result?.sendableText;

    if (!sendableText) {
      return;
    }

    const copiedToClipboard = await copyToClipboard(sendableText);

    if (!copiedToClipboard) {
      return;
    }

    await voiceTurn.recordCopy({ editedText: sendableText });
    setCopied(true);
  }

  function handleRetry() {
    setCopied(false);
    audioPlayer.stop();
    voiceTurn.reset();
    recorder.reset();
    speechRecognition.reset();
    setHeardText("");
    setEditableSendable("");
  }

  const result = voiceTurn.result;
  const disabled = composerState === "uploading" || composerState === "thinking" || composerState === "speaking";
  const canAct = Boolean(result?.sendableText && !result.safety.shouldBlock);
  const permissionDetail = speechRecognition.error ?? recorder.error ?? voiceTurn.error;
  const voiceCapabilityCopy = speechRecognition.available
    ? "语音可用：点击圆点开始，说完再点一次停止。识别结果会先放进下面输入框。"
    : "当前浏览器可能不支持语音转文字；这不是文件位置问题，先在下面输入也能用 Doubao 整理。";

  return (
    <div className="voice-composer page-motion mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-6">
      <header className="flex items-center justify-between gap-3 py-1">
        <Link className="text-lg font-semibold tracking-normal text-foreground" href="/">
          Melog
        </Link>
        <Link className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-[rgba(255,253,249,0.72)] hover:text-foreground" href="/archive">
          历史
        </Link>
      </header>

      {result === null ? (
        <section className="start-mode grid flex-1 content-center gap-7 py-6 text-center">
          <div className="grid gap-4">
            <h1 className="mx-auto max-w-[12ch] text-[34px] font-semibold leading-[1.08] tracking-normal text-foreground sm:text-[40px]">
              今天想把哪句话说出口？
            </h1>
            <p className="mx-auto max-w-[22rem] text-base leading-7 text-muted-foreground">
              不用组织语言。说得乱一点也没关系，我会帮你整理成能发给真人的话。
            </p>
          </div>
          <VoiceOrb disabled={disabled} onPress={handleOrbPress} state={composerState} />
          <VoiceStatus detail={composerState === "idle" ? voiceCapabilityCopy : permissionDetail} state={composerState} />
          <div className="voice-input-panel grid gap-3 text-left">
            {permissionDetail ? <p className="text-center text-sm leading-6 text-muted-foreground">{permissionDetail}</p> : null}
            {heardText ? <p className="text-center text-sm leading-6 text-muted-foreground">我先听成了这句，可以直接改一下再整理。</p> : null}
            <TextFallback compact disabled={disabled} onChange={setHeardText} onSubmit={handleTextSubmit} value={heardText} />
          </div>
        </section>
      ) : (
        <ComposerResultMode
          canAct={canAct}
          copied={copied}
          disabled={disabled}
          onCopy={handleCopy}
          onListen={() => result.voiceReplyText && audioPlayer.speak(result.voiceReplyText)}
          onOrbPress={handleOrbPress}
          onRetry={handleRetry}
          onSendableChange={(text) => {
            setEditableSendable(text);
            setCopied(false);
          }}
          result={result}
          sendableText={editableSendable || result.sendableText}
          state={composerState}
        />
      )}
    </div>
  );
}

function ComposerResultMode({
  result,
  state,
  disabled,
  canAct,
  copied,
  onOrbPress,
  onCopy,
  onListen,
  onRetry,
  onSendableChange,
  sendableText,
}: {
  result: VoiceTurnResult;
  state: ComposerState;
  disabled: boolean;
  canAct: boolean;
  copied: boolean;
  onOrbPress: () => void;
  onCopy: () => void;
  onListen: () => void;
  onRetry: () => void;
  onSendableChange: (text: string) => void;
  sendableText: string;
}) {
  return (
    <section className="result-mode grid gap-5 pb-6">
      <div className="result-topline flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{result.safety.mode === "careful" ? "谨慎表达" : "Melog 已整理"}</p>
          <h1 className="truncate text-xl font-semibold text-foreground">{result.ui.suggestedTitle}</h1>
        </div>
        <VoiceOrb compact disabled={disabled} onPress={onOrbPress} state={state} />
      </div>

      {result.safety.shouldBlock ? <SafetySheet reason={result.safety.reason} /> : null}

      <SendableNote microcopy={result.sendableMicrocopy} onTextChange={onSendableChange} text={sendableText} title={result.sendableTitle} />

      <BottomActions canAct={canAct} copied={copied} onCopy={onCopy} onListen={onListen} onRetry={onRetry} />

      <NextStepNote result={result} />

      <div className={cn("grid gap-3", result.safety.shouldBlock && "opacity-90")}>
        <ResultNote title="Melog 为什么这样整理">
          <p>{result.understanding.oneLineRead}</p>
          <p className="mt-2">{result.deliveryPlan.strategy}</p>
        </ResultNote>
        <TranscriptDisclosure transcript={result.transcript} />
      </div>
    </section>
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
