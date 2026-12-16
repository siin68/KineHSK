import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("Ẩn hiện menu, nhớ lựa chọn riêng trên desktop và mobile", async ({
  page,
}) => {
  const sidebar = page.locator("#learning-sidebar");
  const toggle = page.getByRole("button", { name: /menu bên trái/ });
  const menu = page.getByRole("button", { name: "Mở menu" });
  const shortcuts = page.getByRole("navigation", { name: "Lối tắt" });
  const dialog = page.getByRole("dialog", { name: "Menu KineHSK" });
  async function capture(state: string) {
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    if (process.env.KINE_SCREENSHOTS === "1")
      await page.screenshot({
        path: "docs/screenshots/sidebar-" + state + ".jpg",
        quality: 85,
        animations: "disabled",
      });
    if (process.env.KINE_AXE === "1") {
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      ).toEqual([]);
    }
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
  await sidebar.getByRole("link", { name: "Lộ trình" }).click();
  await expect(page).toHaveURL(/\/learn$/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(toggle).toHaveAccessibleName("Ẩn menu bên trái");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await capture("open");
  await toggle.press("Enter");
  await expect(sidebar).toBeHidden();
  await expect(toggle).toHaveAccessibleName("Hiện menu bên trái");
  await expect(page.locator(".stage")).toHaveCSS("margin-left", "0px");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar).toBeHidden();
  await capture("hidden");
  await page.keyboard.press("Control+k");
  await expect(
    page.getByRole("textbox", { name: "Tra từ nhanh" }),
  ).toBeFocused();
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(shortcuts).toBeVisible();
  await menu.click();
  await dialog.getByRole("button", { name: "Ẩn lối tắt" }).click();
  await expect(shortcuts).toBeHidden();
  await menu.click();
  await expect(dialog).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(dialog).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await toggle.click();
  await expect(sidebar).toBeVisible();
  await capture("tablet");
  await sidebar.getByRole("link", { name: "Từ điển" }).click();
  await expect(page).toHaveURL(/\/dictionary$/);
  await page.reload();
  await expect(sidebar).toBeVisible();
  await page.evaluate(() => scrollTo(0, 600));
  await expect(toggle).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".filters.sticky")).toHaveCSS("top", "72px");
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(shortcuts).toBeHidden();
  await menu.click();
  await dialog.getByRole("button", { name: "Hiện lối tắt" }).click();
  await expect(shortcuts).toBeVisible();
});
