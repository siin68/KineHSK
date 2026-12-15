import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { db } from "../../src/server/repositories/db";
import lessons from "../../content/lessons.json";

test("Thắp đèn Pinyin bằng phím Latin, ôn lại và hết giờ", async ({ page }) => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Chỉ chạy trong DB test");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const root =
    process.env.KINE_SCREENSHOTS === "1"
      ? "docs/screenshots"
      : "test-results/screens";
  const audit: unknown[] = [];
  const game = page.getByRole("main");
  const photo = async (name: string, mobile = false, dark = false) => {
    const width = mobile ? 390 : 1440;
    await page.setViewportSize({ width, height: mobile ? 844 : 960 });
    const colorScheme = dark ? "dark" : "light";
    await page.emulateMedia({ colorScheme });
    await page.waitForFunction(
      (t) => document.documentElement.classList.contains(t),
      colorScheme,
    );
    await page.evaluate(() => document.fonts.ready);
    await game
      .locator("img.festival-art")
      .evaluate((img) => (img as HTMLImageElement).decode());
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: root + "/game-" + name + ".jpg",
      quality: 85,
      animations: "disabled",
      fullPage: true,
    });
    if (process.env.KINE_AXE === "1") {
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      for (const issue of report.violations)
        audit.push([
          name,
          issue.id,
          issue.nodes.map((n) => [n.target, n.failureSummary]),
        ]);
    }
  };
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const api = "/api/v1/me/pinyin";
  const state = async () =>
    (await (await page.request.get(api)).json()).data.recent;
  expect((await page.request.get(api)).status()).toBe(401);
  await page.goto("/games/pinyin");
  await expect(page).toHaveURL(/login\?next=/);
  await button("Học với tư cách khách").click();
  await expect(page).toHaveURL(/games\/pinyin$/);
  await expect(button("Học nhanh 5 từ")).toBeVisible();
  await photo("empty");
  await button("Cách chơi").click();
  await expect(page.getByRole("dialog")).toContainText("bàn phím Latin");
  await button("Đã hiểu").click();
  await button("Bật âm hiệu trò chơi").click();
  await button("Tắt âm hiệu trò chơi").click();
  await button("Học nhanh 5 từ").click();
  await expect(page.locator(".study-card bdi")).toHaveText("nihao");
  await photo("study", true, true);
  for (let i = 1; i <= 4; i++) {
    await expect(page.locator(".game-kicker")).toContainText(i + "/5");
    await button("Đã học, từ tiếp theo").click();
  }
  await button("Hoàn tất học nhanh").click();
  await expect(button("Không dấu")).toHaveAttribute("aria-pressed", "true");
  await expect(button("60 giây")).toHaveAttribute("aria-pressed", "true");
  await button("30 giây").click();
  await button("Bắt đầu chơi").click();
  const input = page.getByRole("textbox", { name: "Gõ Pinyin" });
  await expect(input).toBeVisible();
  const initial = await state();
  expect(initial).toMatchObject({
    seconds: 30,
    tones: false,
    version: 0,
    answers: [],
  });
  const prompt = async () => {
    const text = await page.locator(".live-panel h2").textContent();
    return lessons[0].words.slice(0, 5).find((w) => w.meaningVi === text)!;
  };
  const word = await prompt();
  await input.pressSequentially(word.pinyinNumbered.replace(/[1-5 ]/g, ""));
  await input.press("Enter");
  await expect(game.locator(".last-word")).toContainText(word.simplified);
  await expect(game.locator(".last-word")).toContainText("+10 điểm");
  await photo("play", false, true);
  await page.reload();
  await expect(game.locator(".last-word")).toContainText(word.simplified);
  expect((await state()).remaining).toBeLessThan(initial.remaining);
  await photo("mobile", true);
  await input.fill("zz");
  await button("Gửi").click();
  await expect(page.locator(".last-word")).toContainText("Chưa đúng");
  for (let i = 3; i <= 5; i++) {
    await expect(page.locator(".game-kicker")).toContainText(i + "/5");
    await button("Bỏ qua").click();
  }
  await expect(page.locator("h1")).toHaveText("10 điểm");
  await expect(page.locator(".game-answer")).toHaveCount(5);
  expect(
    new Set((await state()).answers.map((row: { id: string }) => row.id)).size,
  ).toBe(5);
  await photo("result", true, true);
  await page.getByLabel("Sai và bỏ qua").check();
  await expect(page.locator(".game-answer")).toHaveCount(4);
  await button("Đổi chế độ").click();
  await expect(page.getByText("Kỷ lục 10")).toBeVisible();
  await button("Thêm số thanh").click();
  await button("120 giây").click();
  await button("Bắt đầu chơi").click();
  await expect(input).toBeVisible();
  const second = await state();
  expect(second).toMatchObject({ seconds: 120, tones: true, score: 0 });
  await input.fill((await prompt()).pinyinNumbered.replace(/ /g, ""));
  await input.press("Enter");
  await expect(page.locator(".last-word")).toContainText("+10 điểm");
  await db.pinyinRound.update({
    where: { id: second.id },
    data: { deadline: new Date(Date.now() + 3000) },
  });
  await page.reload();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(game.getByText("Hết giờ", { exact: true })).toBeVisible();
  await expect(page.locator(".game-answer")).toHaveCount(1);
  await button("Chơi lại").click();
  await expect(input).toBeVisible();
  expect((await state()).id).not.toBe(second.id);
  await page.getByRole("link", { name: "Phòng học" }).click();
  await expect(page).toHaveURL(/dashboard$/);
  await page.locator(".lantern-link").click();
  await expect(input).toBeVisible();
  expect(audit).toEqual([]);
  expect(errors).toEqual([]);
  await db.$disconnect();
});

test.describe("Bàn phím Latin trên màn hình cảm ứng", () => {
  test.use({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 780 },
  });
  test("Gõ bằng phím Latin tích hợp, đổi bàn phím và xoay ngang khi luyện thanh", async ({
    page,
  }) => {
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const root =
      process.env.KINE_SCREENSHOTS === "1"
        ? "docs/screenshots"
        : "test-results/screens";
    const photo = async (name: string) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: root + "/game-" + name + ".jpg",
        quality: 86,
        animations: "disabled",
      });
    };
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/games/pinyin");
    await button("Học với tư cách khách").tap();
    await button("Học nhanh 5 từ").tap();
    await expect(button("Nghe phát âm")).toBeInViewport({ ratio: 1 });
    await expect(button("Đã học, từ tiếp theo")).toBeInViewport({ ratio: 1 });
    await button("Đã học, từ tiếp theo").tap();
    await button("Từ trước").tap();
    await expect(page.locator(".study-card bdi")).toHaveText("nihao");
    for (let i = 0; i < 4; i++) await button("Đã học, từ tiếp theo").tap();
    await button("Hoàn tất học nhanh").tap();
    await button("Thêm số thanh").tap();
    await expect(page.locator(".game-example bdi")).toHaveText("ni3hao3");
    await expect(button("Bắt đầu chơi")).toBeInViewport({ ratio: 1 });
    await button("Bắt đầu chơi").tap();
    const input = page.getByLabel("Gõ Pinyin");
    const pad = page.getByRole("group", { name: "Phím Latin" });
    await expect(pad).toBeVisible();
    await expect(input).toHaveAttribute("inputmode", "none");
    await button("q").tap();
    await button("u").tap();
    await button("Dùng phím máy").tap();
    await expect(input).toHaveValue("qu");
    await input.selectText();
    await button("Bàn phím Latin").tap();
    await button("n").tap();
    await expect(input).toHaveValue("n");
    await button("Xóa ký tự").tap();
    await expect(input).toHaveValue("");
    const answer = async () => {
      const text = await page.locator(".live-panel h2").textContent();
      const word = lessons[0].words.find((word) => word.meaningVi === text)!;
      const keys = word.pinyinNumbered.replace(/ /g, "");
      for (const key of keys) await button(key).tap();
      await expect(input).toHaveValue(keys);
      await button("Gửi").tap();
      await expect(page.locator(".last-word")).toContainText(word.simplified);
    };
    await answer();
    for (const [width, height] of [
      [320, 568],
      [360, 740],
      [375, 667],
      [390, 844],
      [568, 320],
      [667, 375],
      [768, 1024],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({
        colorScheme: width === 390 ? "dark" : "light",
      });
      if ([320, 390, 667, 768].includes(width)) await photo("pad-" + width);
      for (const item of [
        page.getByRole("link", { name: "Phòng học" }),
        page.getByRole("timer"),
        input,
        button("Gửi"),
        pad,
        button("Bỏ qua"),
      ]) {
        await expect(item, width + " × " + height).toBeInViewport({ ratio: 1 });
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await expect(page.getByRole("link", { name: "Phòng học" })).toHaveCSS(
        "white-space",
        "nowrap",
      );
      if (width === 667) await answer();
    }
    await expect(page.locator(".score-bar")).toContainText("22");
    if (process.env.KINE_AXE === "1") {
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        audit.violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.failureSummary),
        ]),
      ).toEqual([]);
    }
  });
  test("chạm nút gửi và bỏ qua khi ô nhập đang mở, gửi lại sau lỗi mạng", async ({
    page,
  }) => {
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto("/games/pinyin");
    await button("Học với tư cách khách").tap();
    await expect(page).toHaveURL(/games\/pinyin$/);
    await page.waitForLoadState("load");
    await button("Học nhanh 5 từ").tap();
    for (let i = 0; i < 4; i++) await button("Đã học, từ tiếp theo").tap();
    await button("Hoàn tất học nhanh").tap();
    await button("Bắt đầu chơi").tap();
    const input = page.getByLabel("Gõ Pinyin");
    await expect(page.getByRole("group", { name: "Phím Latin" })).toBeVisible();
    await expect(button("1")).toHaveCount(0);
    const text = await page.locator(".live-panel h2").textContent();
    const word = lessons[0].words.find((w) => w.meaningVi === text)!;
    const keys = word.pinyinNumbered.replace(/[1-5 ]/g, "");
    for (const key of keys) await button(key).tap();
    await expect(input).toHaveValue(keys);
    if (process.env.KINE_SCREENSHOTS === "1")
      await page.screenshot({
        path: "docs/screenshots/game-pad-latin.jpg",
        quality: 85,
        animations: "disabled",
      });
    await button("Dùng phím máy").tap();
    await expect(input).toHaveAttribute("inputmode", "text");
    await expect(input).toHaveValue(keys);
    await input.tap();
    await page.setViewportSize({ width: 360, height: 420 });
    await input.press("End");
    await input.press("Backspace");
    await input.press(keys.at(-1)!);
    await expect(input).toHaveValue(keys);
    await expect(button("Gửi")).toBeInViewport({ ratio: 1 });
    if (process.env.KINE_SCREENSHOTS === "1")
      await page.screenshot({
        path: "docs/screenshots/game-touch.jpg",
        quality: 85,
        animations: "disabled",
      });
    await button("Gửi").tap();
    await expect(page.locator(".last-word")).toContainText("+10 điểm");
    await expect(input).toBeFocused();
    await button("Bỏ qua").tap();
    await expect(page.locator(".last-word")).toContainText("Đã bỏ qua");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.route(
      "**/api/v1/me/pinyin",
      async (route) => {
        await route.fetch();
        await route.abort();
      },
      { times: 1 },
    );
    await button("Bỏ qua").tap();
    await button("Thử lại").tap();
    await expect(page.locator(".game-kicker")).toContainText("4/5");
    await expect(page.locator(".score-bar")).toContainText("10");
  });
});
