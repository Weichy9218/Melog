import { runMelogAgent } from "@/lib/melog-agent/run-agent";
import type { VoiceProvider, VoiceTurnInput } from "@/lib/voice/provider";

const defaultTranscript = "我喜欢我的学姐，感谢她带我写论文，我想表白。";

export const mockVoiceProvider: VoiceProvider = {
  async runTurn(input: VoiceTurnInput) {
    const transcript = input.mode === "text" ? input.text?.trim() : input.text?.trim() || defaultTranscript;
    return runMelogAgent(transcript || defaultTranscript);
  },
};
