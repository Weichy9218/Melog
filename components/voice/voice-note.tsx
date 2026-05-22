import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function VoiceNote({
  label,
  children,
  tone = "default",
}: {
  label: string;
  children?: ReactNode;
  tone?: "default" | "melog" | "sendable" | "safety";
}) {
  if (!children) {
    return null;
  }

  return (
    <section
      className={cn(
        "voice-note grid gap-2 rounded-[8px] px-4 py-4 text-left shadow-[0_18px_46px_-38px_rgba(64,47,32,0.44)]",
        tone === "melog" && "voice-note-melog",
        tone === "sendable" && "voice-note-sendable",
        tone === "safety" && "voice-note-safety",
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <div className="whitespace-pre-wrap text-[15px] leading-7 text-foreground sm:text-base sm:leading-8">{children}</div>
    </section>
  );
}
