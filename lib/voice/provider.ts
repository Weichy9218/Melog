import type { InputModeValue, MelogVoiceAgentResult } from "@/lib/melog-agent/schema";

export type VoiceTurnInput = {
  mode: InputModeValue;
  text?: string;
  audio?: File;
};

export type VoiceProvider = {
  runTurn(input: VoiceTurnInput): Promise<MelogVoiceAgentResult>;
};
