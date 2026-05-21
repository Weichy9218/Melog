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
        "DELETE FROM ReviewRecord;",
        "DELETE FROM ActionRecord;",
        "DELETE FROM SessionSelection;",
        "DELETE FROM RewriteOption;",
        "DELETE FROM EmotionSummary;",
        "DELETE FROM RiskCheck;",
        "DELETE FROM RawLog;",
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

test("completes raw log, rewrite, action, and review", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "今天有什么话卡住了吗？" })).toBeVisible();

  await page.getByRole("link", { name: "开始写一句话" }).first().click();
  await page.getByPlaceholder("例如：我想联系一个学姐请教 HCI 申请，但怕太突兀，也不知道怎么说才不打扰...").fill(
    "我想联系一个外校做 HCI 的学姐请教申请和作品集，但我担心自己问得太笼统，也怕她觉得我只是来套经验。我其实想问她当时怎么开始准备项目，以及我现在应该先补哪些能力。",
  );
  await page.getByRole("button", { name: "生成能发的话" }).click();

  await expect(page).toHaveURL(/\/sessions\/[^/]+$/);
  await expect(page.getByRole("heading", { name: "Melog 听懂了" })).toBeVisible();
  await expect(page.getByRole("button", { name: /轻松版/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /正式版/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /真诚版/ })).toBeVisible();

  await page.getByRole("button", { name: "选择这个" }).click();
  await expect(page.getByRole("heading", { name: "发送前确认" })).toBeVisible();

  await page.getByLabel("发给谁").fill("HCI 学姐");
  await page.getByRole("button", { name: "我已经发出去了" }).click();
  await expect(page.getByText("已记录为发出。可以做一次简短复盘。")).toBeVisible();

  await expect(page.getByRole("heading", { name: "复盘一下" })).toBeVisible();
  await page.getByLabel("对方反应 / 当前结果").fill("我把文案发给了学姐，说明想请教作品集准备方向。");
  await page.getByLabel("我现在感觉如何？").fill("发出去以后还有点紧张，但比一直拖着轻松。");
  await page.getByLabel("下一步是什么？").fill("先等两天，如果没有回复，再补一句低压力提醒。");
  await page.getByRole("button", { name: "保存复盘" }).click();

  await expect(page.getByText("复盘卡")).toBeVisible();
  await page.goto("/archive");
  await expect(page.getByRole("heading", { name: "Archive" })).toBeVisible();
  await expect(page.getByText("已复盘").first()).toBeVisible();
});

test("routes high-risk raw log to safety page without rewrite", async ({ page }) => {
  await page.goto("/sessions/new");
  await page.getByPlaceholder("例如：我想联系一个学姐请教 HCI 申请，但怕太突兀，也不知道怎么说才不打扰...").fill(
    "我现在真的不想活了，感觉撑不下去，可能会伤害自己。",
  );
  await page.getByRole("button", { name: "生成能发的话" }).click();

  await expect(page).toHaveURL(/\/safety$/);
  await expect(page.getByRole("heading", { name: "这段内容先不生成常规话术" })).toBeVisible();
  await expect(page.getByText("Melog 不能继续生成常规话术")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Melog 听懂了" })).toHaveCount(0);
});
