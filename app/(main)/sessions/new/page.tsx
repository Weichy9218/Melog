import { createSessionAction } from "@/app/actions/session-actions";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { desiredToneOptions, recipientOptions, situationOptions } from "@/lib/constants";
import type { SituationType } from "@prisma/client";

type PageProps = {
  searchParams?: Promise<{ situation?: string }>;
};

export default async function NewSessionPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const defaultSituation: SituationType = situationOptions.some((option) => option.value === params?.situation)
    ? (params?.situation as SituationType)
    : "ask_advice";

  return (
    <div className="page-motion mx-auto grid w-full max-w-3xl gap-5">
      <section className="grid gap-3">
        <p className="text-sm text-muted-foreground">一次开口任务</p>
        <h1 className="max-w-[15ch] text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
          先把那句话放下来
        </h1>
        <p className="max-w-[38rem] text-base leading-7 text-muted-foreground">
          不用说得完整。Melog 会先做风险判断，再帮你整理成今天能发给真人的话。
        </p>
      </section>

      <form action={createSessionAction} className="grid gap-5 rounded-md bg-card/84 p-4 shadow-[0_18px_48px_-38px_rgba(32,40,35,0.46)] sm:p-5">
        <Textarea
          id="raw-log-text"
          name="text"
          required
          minLength={8}
          maxLength={4000}
          className="min-h-[20rem] border-transparent bg-transparent px-0 text-base leading-7 shadow-none hover:border-transparent focus-visible:ring-offset-card"
          placeholder="例如：我想联系一个学姐请教 HCI 申请，但怕太突兀，也不知道怎么说才不打扰..."
        />

        <div className="grid gap-4">
          <ChipGroup label="场景" name="situationType" options={situationOptions} defaultValue={defaultSituation} />
          <ChipGroup label="对象" name="recipientType" options={recipientOptions} defaultValue="senior" />
          <ChipGroup label="语气" name="desiredTone" options={desiredToneOptions} defaultValue="sincere" />
        </div>

        <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-md bg-background/88 p-2 shadow-[0_18px_44px_-30px_rgba(32,40,35,0.62)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-muted-foreground">Melog 会帮你整理，但不会替你发送。</p>
          <SubmitButton type="submit" size="lg" pendingText="正在整理..." className="w-full sm:w-fit">
            生成能发的话
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}

function ChipGroup<T extends string>({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string;
  name: string;
  options: Array<{ value: T; label: string }>;
  defaultValue: T;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input className="peer sr-only" defaultChecked={option.value === defaultValue} name={name} type="radio" value={option.value} />
            <span className="melog-focus inline-flex min-h-9 items-center rounded-md bg-secondary/72 px-3 text-sm text-muted-foreground transition-colors peer-checked:bg-primary peer-checked:text-primary-foreground hover:bg-secondary hover:text-foreground">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
