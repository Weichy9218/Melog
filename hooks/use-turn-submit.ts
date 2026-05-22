"use client";

import { useCallback, useState } from "react";

export type ComposerState = "idle" | "listening" | "drafting" | "speaking" | "done" | "blocked" | "error";

export type DeliveryMove = "direct_message" | "ask_for_meeting" | "soft_opening" | "set_boundary" | "safety_support";

export type TurnResult = {
  input: {
    raw: string;
    normalized: string;
  };
  understanding: {
    intent: string;
    targetPerson?: string;
    relationshipType?: string;
    emotionPrimary: string;
    emotionSecondary: string[];
    sensitivity: "low" | "medium" | "high";
    oneLineRead: string;
  };
  safety: {
    mode: "normal" | "careful" | "blocked";
    riskLevel: "low" | "medium" | "high";
    shouldBlock: boolean;
    reason?: string;
  };
  deliveryPlan: {
    move: DeliveryMove;
    goal: string;
    strategy: string;
    shouldAvoid: string[];
  };
  melogReason: string;
  draft: {
    title: string;
    text: string;
    microcopy: string;
  };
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

export type TurnSubmitResult = {
  sessionId: string;
  turnId: string;
  result: TurnResult;
};

export type SubmitTurnInput = {
  inputMode: "text" | "speech";
  text: string;
  sessionId?: string;
  previousTurnId?: string;
  currentDraftText?: string;
};

export function useTurnSubmit() {
  const [state, setState] = useState<ComposerState>("idle");
  const [result, setResult] = useState<TurnSubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitTurn = useCallback(async (input: SubmitTurnInput) => {
    setError(null);
    setState("drafting");

    const response = await fetch("/api/turns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string; message?: string } | null;
      setState("error");
      setError(payload?.message ?? "刚刚没整理成功，可以再试一次。");
      return null;
    }

    const nextResult = (await response.json()) as TurnSubmitResult;
    setResult(nextResult);
    setState(nextResult.result.safety.shouldBlock ? "blocked" : "done");
    return nextResult;
  }, []);

  const recordCopy = useCallback(
    async (input?: { turnId?: string; editedText?: string }) => {
      const turnId = input?.turnId ?? result?.turnId;

      if (!turnId) {
        return false;
      }

      const response = await fetch(`/api/turns/${turnId}/copy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editedText: input?.editedText }),
      });

      return response.ok;
    },
    [result?.turnId],
  );

  const reset = useCallback(() => {
    setState("idle");
    setResult(null);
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
