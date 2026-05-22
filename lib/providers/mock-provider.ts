import { runMelogAgent } from "@/lib/melog-agent/run-agent";
import type { TurnProvider, TurnProviderInput } from "@/lib/providers/provider";

const defaultInput = "我喜欢我的学姐，感谢她带我写论文，我想表白。";

export const mockProvider: TurnProvider = {
  async runTurn(input: TurnProviderInput) {
    return runMelogAgent(input.text.trim() || defaultInput);
  },
};
