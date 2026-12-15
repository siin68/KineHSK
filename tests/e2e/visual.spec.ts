import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { db } from "../../src/server/repositories/db";
import { mkdirSync, writeFileSync } from "node:fs";
import { createAccount } from "../../src/server/auth/accounts";
import {
  begin,
  recordAnswer,
  submit,
  attempt,
} from "../../src/server/services/attempts";
import { keySchema } from "../../src/features/lesson/model";
import { randomUUID } from "node:crypto";
test("Giao diện desktop và mobile, sáng và tối", async ({ page }) => {
  test.setTimeout(280000);
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Chỉ chạy trong DB test");
  const email = randomUUID() + "@test.invalid",
    password = randomUUID();
  await createAccount({ email, password, name: "Minh" });
  const u = await db.user.update({ where: { email }, data: { role: "ADMIN" } });
  const { id } = await begin(u.id, { lessonId: "chao-hoi" });
  const view = await attempt(u.id, id);
  const word = await db.wordSense.findFirstOrThrow({
    where: { word: { simplified: "你好" } },
  });
  const done = await begin(u.id, { lessonId: "cam-on" });
  const data = await attempt(u.id, done.id);
  for (const item of data.items) {
    const q = await db.exercise.findUniqueOrThrow({ where: { id: item.id } });
    await recordAnswer(u.id, done.id, {
      exerciseId: item.id,
      requestId: randomUUID(),
      answer: {
        type: q.type,
        value: keySchema.parse(q.answerJson).solutions[0],
      },
    });
  }
  await submit(u.id, done.id, { requestId: randomUUID() });
  await db.savedWord.create({ data: { userId: u.id, senseId: word.id } });
  const root =
    process.env.KINE_SCREENSHOTS === "1"
      ? "docs/screenshots"
      : "test-results/screens";
  mkdirSync(root, { recursive: true });
  const exceptions: string[] = [];
  page.on("pageerror", (err) => exceptions.push(err.message));
  await page.addInitScript(() => {
    const m = { lcp: 0, cls: 0 };
    Object.assign(window, { perf: m });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) m.lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        const v = e as PerformanceEntry & {
          hadRecentInput: boolean;
          value: number;
        };
        if (!v.hadRecentInput) m.cls += v.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  const metrics = [];
  const violations: unknown[] = [];
  const pages = [
    "/",
    "/login",
    "/onboarding",
    "/dashboard",
    "/learn",
    "/learn/chao-hoi",
    "/session/" + view.id,
    "/session/" + done.id + "/result",
    "/vocabulary",
    "/words/" + word.id,
    "/hanzi",
    "/hanzi/你",
    "/practice/writing",
    "/review",
    "/dictionary?q=nihao",
    "/notebook",
    "/practice/listening",
    "/practice/speaking",
    "/practice/reading",
    "/dialogues",
    "/exams",
    "/progress",
    "/settings",
    "/admin",
    "/admin/imports",
    "/games/pinyin",
  ];
  const sizes = [
    { width: 1440, height: 960 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 360, height: 800 },
    { width: 390, height: 844 },
  ];
  for (const [i, path] of pages.entries()) {
    if (i === 2) {
      await page.getByLabel("Email").fill(email);
      await page.locator('input[type="password"]').fill(password);
      await page.getByRole("button", { name: "Đăng nhập" }).click();
      await expect(page).toHaveURL(/dashboard$/);
    }
    await page.setViewportSize(sizes[0]);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(path);
    await expect(page.locator("h1:visible").first(), path).toBeVisible();
    await expect(page.getByText("Chưa thể tải nội dung")).toHaveCount(0);
    if (path === "/games/pinyin") {
      await expect(page.getByText("10 từ đã học")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Bắt đầu chơi" }),
      ).toBeVisible();
    }
    if (i === 11 || i === 12)
      await expect(page.locator(".writer svg path").first()).toBeAttached();
    for (const sz of sizes) {
      await page.setViewportSize(sz);
      for (const mode of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: mode });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(
          (t) => document.documentElement.classList.contains(t),
          mode,
        );
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          path + " " + mode,
        ).toBeLessThanOrEqual(sz.width);
        if ([1440, 390].includes(sz.width) && process.env.KINE_AXE === "1") {
          const audit = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();
          for (const v of audit.violations)
            violations.push({
              ui: i + 1,
              width: sz.width,
              mode,
              issue: v.id,
              items: v.nodes
                .slice(0, 3)
                .map((n) => ({ target: n.target, why: n.failureSummary })),
            });
        }
        if (
          process.env.KINE_SCREENSHOTS === "1" &&
          [390, 1440].includes(sz.width)
        )
          await page.screenshot({
            path:
              root +
              "/ui-" +
              String(i + 1).padStart(2, "0") +
              "-" +
              sz.width +
              "-" +
              mode +
              ".jpg",
            quality: 76,
            animations: "disabled",
            type: "jpeg",
            maskColor: "#b5cbca",
            mask:
              i === 22
                ? [page.locator(".heading p")]
                : i === 24
                  ? [page.locator(".panel:not(form)")]
                  : [],
          });
      }
    }
    metrics.push({
      ui: i + 1,
      ...(await page.evaluate(
        () =>
          (window as unknown as { perf: { lcp: number; cls: number } }).perf,
      )),
    });
  }
  writeFileSync(root + "/timing.json", JSON.stringify(metrics, null, 2));
  if (process.env.KINE_AXE === "1") {
    writeFileSync(
      root + "/accessibility.json",
      JSON.stringify(violations, null, 2),
    );
    expect(violations).toEqual([]);
  }
  expect(exceptions).toEqual([]);
  await db.$disconnect();
});
