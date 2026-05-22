import type { InputModeValue, MelogTurnResult } from "@/lib/melog-agent/schema";

export type TurnProviderInput = {
  inputMode: InputModeValue;
  text: string;
};

export type TurnProvider = {
  runTurn(input: TurnProviderInput): Promise<MelogTurnResult>;
};
