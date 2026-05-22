import { doubaoPolishProvider, hasDoubaoConfig } from "@/lib/providers/doubao-polish-provider";
import { mockProvider } from "@/lib/providers/mock-provider";
import type { TurnProvider } from "@/lib/providers/provider";

export function getTurnProvider(): TurnProvider {
  if (process.env.MELOG_VOICE_PROVIDER === "mock") {
    return mockProvider;
  }

  if (hasDoubaoConfig()) {
    return doubaoPolishProvider;
  }

  return mockProvider;
}
