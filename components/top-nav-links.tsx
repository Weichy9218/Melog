"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export function TopNavLinks() {
  const pathname = usePathname();
  const isArchive = pathname.startsWith("/archive");
  const isNewSession = pathname.startsWith("/sessions/new");

  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      <Link
        aria-current={isArchive ? "page" : undefined}
        className={cn(
          "rounded-sm px-2.5 py-1 transition-colors hover:bg-secondary hover:text-foreground",
          isArchive && "bg-secondary text-foreground",
        )}
        href="/archive"
      >
        历史
      </Link>
      <Link
        aria-current={isNewSession ? "page" : undefined}
        className={cn(
          "rounded-sm bg-secondary px-2.5 py-1 text-secondary-foreground transition-colors hover:bg-muted",
          isNewSession && "bg-primary text-primary-foreground hover:bg-primary/92",
        )}
        href="/sessions/new"
      >
        开始写
      </Link>
    </div>
  );
}
