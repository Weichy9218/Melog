import { hasDoubaoConfig, doubaoVoiceProvider } from "@/lib/voice/doubao-provider";
import { mockVoiceProvider } from "@/lib/voice/mock-provider";
import type { VoiceProvider } from "@/lib/voice/provider";

export function getVoiceProvider(): VoiceProvider {
  if (process.env.MELOG_VOICE_PROVIDER === "mock") {
    return mockVoiceProvider;
  }

  if (hasDoubaoConfig()) {
    return doubaoVoiceProvider;
  }

  return mockVoiceProvider;
}
