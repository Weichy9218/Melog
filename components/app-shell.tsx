import Link from "next/link";
import type { ReactNode } from "react";

import { TopNavLinks } from "@/components/top-nav-links";
import { cn } from "@/lib/utils";

export function AppShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <main className={cn("mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-5 sm:px-6 sm:py-7", className)}>
      {children}
    </main>
  );
}

export function TopNav() {
  return (
    <nav className="sticky top-3 z-20 mb-6 flex items-center justify-between gap-3 rounded-md border bg-card/82 px-3 py-2 text-sm shadow-[0_16px_38px_-32px_rgba(32,40,35,0.52)] backdrop-blur-md">
      <Link className="flex items-center gap-2 font-semibold text-foreground transition-colors hover:text-primary" href="/">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
          M
        </span>
        <span>Melog</span>
      </Link>
      <TopNavLinks />
    </nav>
  );
}
