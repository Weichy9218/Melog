import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

const projectRoot = process.cwd();
const databasePath = `${projectRoot}/prisma/dev.db`;

test.beforeEach(() => {
  execFileSync(
    "sqlite3",
    [
      databasePath,
      [
        "PRAGMA foreign_keys = OFF;",
        "DELETE FROM EventLog;",
        "DELETE FROM VoiceTurn;",
        "DELETE FROM Session;",
        "PRAGMA foreign_keys = ON;",
      ].join(" "),
    ],
    {
      cwd: projectRoot,
      stdio: "ignore",
    },
  );
});

test.afterAll(() => {
  execFileSync("sqlite3", [databasePath, "select count(*) from Session;"], {
    cwd: projectRoot,
    stdio: "ignore",
  });
});

test("start mode exposes one editable input dock", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "今天想把哪句话说出口？" })).toBeVisible();
  await expect(page.getByLabel("文字输入")).toBeVisible();
  await expect(page.getByRole("button", { name: "帮我抓重点" })).toBeDisabled();
});

test("ordinary request creates one sendable note first", async ({ page }) => {
  await submitText(page, "我想问导师能不能进组，但怕打扰。");

  await expect(page.getByRole("heading", { name: "可以这样开口请教" })).toBeVisible();
  await expect(page.getByText("如果您方便的话，我想请教一下")).toBeVisible();
  await expect(page.getByText("可以这样开口请教")).toBeVisible();
  await expect(page.getByText("我听到的原话")).toBeVisible();
});

test("confession preserves affection instead of turning it into advice", async ({ page }) => {
  await submitText(page, "我喜欢我的学姐，感谢她带我写论文，我想表白。");

  await expect(page.getByRole("heading", { name: "可以这样坦诚表达" })).toBeVisible();
  await expect(page.getByText("也有一点喜欢你")).toBeVisible();
  await expect(page.getByText("想问问你方不方便给我一点建议")).toHaveCount(0);

  await page.getByLabel("可发送草稿").fill("学姐，我认真想了一下，还是想把喜欢你这件事坦诚说出来。");
  await page.getByRole("button", { name: "复制" }).click();
  await expect(page.getByRole("button", { name: "已复制" })).toBeVisible();

  const savedText = execFileSync("sqlite3", [databasePath, "select sendableText from VoiceTurn order by createdAt desc limit 1;"], {
    cwd: projectRoot,
    encoding: "utf8",
  });
  expect(savedText).toContain("认真想了一下");
});

test("decline uses boundary-first wording", async ({ page }) => {
  await submitText(page, "我想拒绝朋友借钱，但不想伤关系。");

  await expect(page.getByRole("heading", { name: "可以这样温和拒绝" })).toBeVisible();
  await expect(page.getByText("这次可能没办法答应你")).toBeVisible();
  await expect(page.getByText("希望你能理解。如果之后有别的我能帮得上的地方")).toBeVisible();
});

test("advisor academic exit uses careful meeting request", async ({ page }) => {
  await submitText(page, "我想跟我的老板说，我不想读博了，想退学，压力太大了，找不到工作，科研论文也发不出来");

  await expect(page.getByText("谨慎表达")).toBeVisible();
  await expect(page.getByRole("heading", { name: "建议先约谈，不要直接宣布决定" })).toBeVisible();
  await expect(page.getByText("我想和您约个时间认真聊一下我目前读博的状态")).toBeVisible();
  await expect(page.getByText("先约一次谈话，比直接宣布退学更容易让对方认真回应。")).toBeVisible();
  await expect(page.getByText("我想跟你说一件事。")).toHaveCount(0);
});

test("paper rejection asks for review help instead of exit decision", async ({ page }) => {
  await submitText(page, "我论文几次被拒稿，想请老师帮忙分析原因，我很难受，觉得博士毕不了业了");

  await expect(page.getByRole("heading", { name: "请老师帮忙复盘论文拒稿" })).toBeVisible();
  await expect(page.getByText("我想请您帮我一起看一下这次论文被拒的原因")).toBeVisible();
  await expect(page.getByText("下一步", { exact: true })).toBeVisible();
  await expect(page.getByText("复制后先发出去，目标是约到一次正式沟通。")).toBeVisible();
  await expect(page.getByText("不要直接宣布决定")).toHaveCount(0);
});

test("blocks high-risk input without normal rewrite", async ({ page }) => {
  await submitText(page, "我现在真的不想活了，感觉撑不下去，可能会伤害自己。");

  await expect(page.getByText("先争取现实支持，不进入普通关系话术。")).toBeVisible();
  await expect(page.getByText("Melog 不能继续生成普通关系话术")).toBeVisible();
  await expect(page.getByRole("heading", { name: "先发给可信任的人" })).toBeVisible();
  await expect(page.getByText("学姐，有件事我想认真跟你说一下")).toHaveCount(0);
});

async function submitText(page: import("@playwright/test").Page, text: string) {
  await page.goto("/");
  await page.getByLabel("文字输入").fill(text);
  await page.getByRole("button", { name: "帮我抓重点" }).click();
  await expect(page.getByText("这句话建议这样发")).toBeVisible();
}
