import { Check } from "lucide-react";

import { stageLabels } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Stepper({ current = 0 }: { current?: number }) {
  return (
    <div className="rounded-md border bg-card/72 p-2 shadow-[0_14px_34px_-32px_rgba(32,40,35,0.52)]">
      <div className="grid grid-cols-5 gap-2">
      {stageLabels.map((label, index) => {
        const isDone = index < current;
        const isCurrent = index === current;

        return (
          <div key={label} className="flex flex-col gap-2">
            <div
              className={cn(
                "h-1.5 rounded-full bg-border transition-colors",
                isDone && "bg-primary",
                isCurrent && "bg-accent",
              )}
            />
            <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border bg-card text-[11px] transition-colors",
                  isDone && "border-primary bg-primary text-primary-foreground",
                  isCurrent && "border-accent bg-accent text-accent-foreground",
                )}
              >
                {isDone ? <Check className="h-3 w-3" /> : index + 1}
              </span>
              <span className={cn("truncate", isCurrent && "font-medium text-foreground")}>{label}</span>
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}
