import { VoiceNote } from "@/components/voice/voice-note";

export function SafetySheet({ reason }: { reason?: string }) {
  return (
    <VoiceNote label="安全提示" tone="safety">
      {`Melog 不能继续生成普通关系话术。${reason ? `\n\n原因：${reason}` : ""}\n\n如果你觉得自己或他人马上可能受伤，请立即联系身边可信任的人、学校支持资源或当地紧急帮助。`}
    </VoiceNote>
  );
}
