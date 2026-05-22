"use client";

import { useCallback, useState } from "react";

export type ComposerState = "idle" | "permission_needed" | "listening" | "uploading" | "thinking" | "speaking" | "done" | "blocked" | "error";

export type VoiceTurnResult = {
  sessionId: string;
  turnId: string;
  transcript: string;
  understanding: {
    intent: string;
    targetPerson?: string;
    relationshipType?: string;
    emotionPrimary: string;
    emotionSecondary: string[];
    oneLineRead: string;
  };
  safety: {
    mode: "normal" | "careful" | "blocked";
    riskLevel: "low" | "medium" | "high";
    shouldBlock: boolean;
    reason?: string;
  };
  deliveryPlan: {
    goal: string;
    strategy: string;
    shouldAvoid: string[];
    firstMove: "send_direct_message" | "ask_for_meeting" | "soft_opening" | "set_boundary" | "safety_support";
  };
  voiceReplyText: string;
  voiceReplyAudioBase64?: string;
  sendableTitle: string;
  sendableText: string;
  sendableMicrocopy: string;
  quality: {
    preservesUserIntent: boolean;
    notJustParaphrase: boolean;
    notTooGeneric: boolean;
    relationshipAware: boolean;
    sendableInWechat: boolean;
    shouldRegenerate: boolean;
  };
  ui: {
    mood: "soft" | "warm" | "careful" | "celebrate" | "safety";
    suggestedTitle: string;
  };
};

export function useVoiceTurn() {
  const [state, setState] = useState<ComposerState>("idle");
  const [result, setResult] = useState<VoiceTurnResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitTurn = useCallback(
    async (input: { mode: "voice" | "text"; text?: string; audio?: Blob; sessionId?: string }) => {
      setError(null);
      setState(input.mode === "voice" ? "uploading" : "thinking");

      const formData = new FormData();
      formData.set("mode", input.mode);

      if (input.sessionId) {
        formData.set("sessionId", input.sessionId);
      }

      if (input.text) {
        formData.set("text", input.text);
      }

      if (input.audio) {
        formData.set("audio", input.audio, "melog-turn.webm");
      }

      const response = await fetch("/api/voice/turn", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string; message?: string } | null;
        setState(payload?.error === "stt_unavailable" ? "permission_needed" : "error");
        setError(payload?.message ?? "刚刚没整理成功，可以再说一次。");
        return null;
      }

      const nextResult = (await response.json()) as VoiceTurnResult;
      setResult(nextResult);
      setState(nextResult.safety.shouldBlock ? "blocked" : "done");
      return nextResult;
    },
    [],
  );

  const recordCopy = useCallback(async (input?: { sessionId?: string; turnId?: string; editedText?: string }) => {
    const sessionId = input?.sessionId ?? result?.sessionId;
    const turnId = input?.turnId ?? result?.turnId;

    if (!sessionId || !turnId) {
      return false;
    }

    const response = await fetch(`/api/sessions/${sessionId}/copy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ turnId, editedText: input?.editedText }),
    });

    return response.ok;
  }, [result?.sessionId, result?.turnId]);

  const reset = useCallback(() => {
    setState("idle");
    setError(null);
  }, []);

  return {
    state,
    setState,
    result,
    error,
    submitTurn,
    recordCopy,
    reset,
  };
}
