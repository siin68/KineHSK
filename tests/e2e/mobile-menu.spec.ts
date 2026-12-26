import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});

test("Menu cảm ứng, lối tắt Pinyin và đường về phòng học", async ({ page }) => {
  const menu = page.getByRole("button", { name: "Mở menu" });
  const dialog = page.getByRole("dialog", { name: "Menu KineHSK" });
  const bottom = page.getByRole("navigation", { name: "Lối tắt" });
  await page.goto("/games/pinyin");
  await page.getByRole("button", { name: "Học với tư cách khách" }).tap();
  await page.getByRole("link", { name: "Phòng học" }).tap();
  await expect(bottom.getByRole("link")).toHaveCount(4);
  await expect(page.locator(".dashboard .banner")).toBeInViewport({
    ratio: 1,
  });
  await menu.tap();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Quản trị" })).toHaveCount(0);
  const game = dialog.getByRole("link", { name: "Thắp đèn Pinyin" });
  await expect(game).toBeInViewport({ ratio: 1 });
  if (process.env.KINE_SCREENSHOTS === "1") {
    await page.screenshot({
      path: "docs/screenshots/mobile-menu.jpg",
      quality: 85,
      animations: "disabled",
    });
  }
  if (process.env.KINE_AXE === "1") {
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      report.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.failureSummary),
      ]),
    ).toEqual([]);
  }
  await dialog.getByRole("button", { name: "Đóng" }).tap();
  await expect(dialog).not.toBeVisible();
  await menu.tap();
  await dialog.getByRole("button", { name: "Ẩn lối tắt" }).tap();
  await expect(dialog).toBeHidden();
  await expect(bottom).toBeHidden();
  await page.reload();
  await expect(menu).toBeVisible();
  await expect(bottom).toBeHidden();
  if (process.env.KINE_SCREENSHOTS === "1")
    await page.screenshot({
      path: "docs/screenshots/mobile-shortcuts-hidden.jpg",
      quality: 85,
      animations: "disabled",
    });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: "dark" });
  await menu.tap();
  const restore = dialog.getByRole("button", { name: "Hiện lối tắt" });
  await expect(restore).toBeInViewport({ ratio: 1 });
  await restore.tap();
  await expect(bottom.getByRole("link")).toHaveCount(4);
  await page.reload();
  await expect(bottom).toBeVisible();
  await menu.tap();
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
    320,
  );
  await game.tap();
  await expect(page).toHaveURL(/games\/pinyin$/);
  await expect(
    page.getByRole("button", { name: "Học nhanh 5 từ" }),
  ).toBeInViewport({ ratio: 1 });
});
