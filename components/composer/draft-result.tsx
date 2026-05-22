"use client";

import { useState } from "react";

import { CopyBar } from "@/components/composer/copy-bar";
import { DecisionBrief } from "@/components/composer/decision-brief";
import { DraftNote } from "@/components/composer/draft-note";
import { RevisionDock } from "@/components/composer/revision-dock";
import { SafetyResult } from "@/components/composer/safety-result";
import { TranscriptDisclosure } from "@/components/composer/transcript-disclosure";
import type { ComposerState, TurnSubmitResult } from "@/hooks/use-turn-submit";

export function DraftResult({
  turn,
  state,
  copied,
  canAct,
  draftText,
  onCopy,
  onListen,
  onRetry,
  onRevise,
  onDraftChange,
}: {
  turn: TurnSubmitResult;
  state: ComposerState;
  copied: boolean;
  canAct: boolean;
  draftText: string;
  onCopy: () => void;
  onListen: () => void;
  onRetry: () => void;
  onRevise: (instruction: string) => Promise<void> | void;
  onDraftChange: (text: string) => void;
}) {
  const result = turn.result;
  const isDrafting = state === "drafting";
  const [revisionOpen, setRevisionOpen] = useState(false);

  async function handleRevise(instruction: string) {
    await onRevise(instruction);
    setRevisionOpen(false);
  }

  function handleCopy() {
    setRevisionOpen(false);
    onCopy();
  }

  return (
    <section className="result-mode grid gap-5 pb-6" aria-busy={isDrafting}>
      <div className="result-topline grid gap-1">
        <p className="text-sm text-muted-foreground">{isDrafting ? "我在继续调整这条。" : result.safety.mode === "careful" ? "谨慎表达" : result.safety.shouldBlock ? "先暂停整理" : "建议这样发"}</p>
      </div>

      {result.safety.shouldBlock ? <SafetyResult reason={result.safety.reason} /> : null}

      <DraftNote microcopy={result.draft.microcopy} onTextChange={onDraftChange} text={draftText} title={result.draft.title} />

      <CopyBar canAct={canAct} copied={copied} onCopy={handleCopy} onListen={onListen} onRetry={onRetry} />

      <DecisionBrief copied={copied} result={result} />

      {!result.safety.shouldBlock ? (
        <RevisionDock disabled={isDrafting || copied} onOpenChange={setRevisionOpen} onSubmit={handleRevise} open={revisionOpen} />
      ) : null}

      <TranscriptDisclosure transcript={result.input.raw} />
    </section>
  );
}
