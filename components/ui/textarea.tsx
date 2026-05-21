import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "melog-focus min-h-32 w-full rounded-md border bg-card/86 px-3 py-2 text-sm leading-6 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] transition-colors placeholder:text-muted-foreground hover:border-ring/45 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
