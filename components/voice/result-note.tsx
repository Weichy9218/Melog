import type { ReactNode } from "react";

export function ResultNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="result-note grid gap-2">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <div className="text-sm leading-7 text-muted-foreground sm:text-[15px]">{children}</div>
    </section>
  );
}
