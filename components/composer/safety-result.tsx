export function SafetyResult({ reason }: { reason?: string }) {
  return (
    <section className="safety-result grid gap-2 rounded-[var(--radius-control)] bg-[rgba(255,248,245,0.76)] p-4 text-left">
      <p className="text-sm font-semibold text-foreground">安全提示</p>
      <div className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
        {`Melog 不能继续生成普通关系话术。${reason ? `\n\n原因：${reason}` : ""}\n\n如果你觉得自己或他人马上可能受伤，请立即联系身边可信任的人、学校支持资源或当地紧急帮助。`}
      </div>
    </section>
  );
}
