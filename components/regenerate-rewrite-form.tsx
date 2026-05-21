import { regenerateRewritesAction } from "@/app/actions/session-actions";
import { SubmitButton } from "@/components/submit-button";

export function RegenerateRewriteForm({ sessionId }: { sessionId: string }) {
  return (
    <form action={regenerateRewritesAction} className="grid justify-items-end gap-2">
      <input name="sessionId" type="hidden" value={sessionId} />
      <SubmitButton type="submit" variant="outline" size="sm" pendingText="生成中...">
        重新生成
      </SubmitButton>
    </form>
  );
}
