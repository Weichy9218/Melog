import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

export function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="grid gap-1">
        <Label htmlFor={htmlFor}>{label}</Label>
        {hint ? <p className="text-xs leading-5 text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}
