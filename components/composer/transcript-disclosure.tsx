export function TranscriptDisclosure({ transcript }: { transcript: string }) {
  return (
    <details className="transcript-disclosure group">
      <summary className="melog-focus cursor-pointer rounded-[var(--radius-control)] px-1 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        我听到的原话
      </summary>
      <p className="mt-2 whitespace-pre-wrap rounded-[var(--radius-control)] bg-[rgba(255,252,247,0.62)] p-4 text-sm leading-7 text-muted-foreground">
        {transcript}
      </p>
    </details>
  );
}
