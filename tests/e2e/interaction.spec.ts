import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function capture(page: Page, view: string) {
  if (process.env.KINE_UI_IMAGES !== "1") return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images)
        .filter(
          (img) =>
            img.getBoundingClientRect().top < innerHeight && img.offsetWidth,
        )
        .map((img) => img.decode()),
    );
  });
  await page.screenshot({
    path: "docs/screenshots/polish-" + view + ".jpg",
    animations: "disabled",
    quality: 85,
  });
}

test("Thao tác trên thẻ từ, nút nhấn và chế độ giảm chuyển động", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const fit = async (width: number) => {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  };
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.goto("/");
  await button("Học thử ngay").click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
  const deck = page.getByRole("region", { name: "Học từ mới" });
  await expect(deck).toBeVisible();
  await capture(page, "lesson-desktop");
  const start = button("Làm bài tập");
  await start.hover();
  await expect(start).toHaveCSS("translate", "0px -2px");
  await page.mouse.down();
  await expect(start).toHaveCSS("translate", "0px 2px");
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await start.hover();
  await expect(start).toHaveCSS("translate", "none");
  await page.mouse.move(0, 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await deck.scrollIntoViewIfNeeded();
  await expect(
    deck.getByRole("button", { name: /Hiện nghĩa/ }),
  ).toBeInViewport();
  await fit(390);
  await capture(page, "lesson-mobile");
  await start.click();
  await expect(page).toHaveURL(/session/);
  const check = button("Kiểm tra");
  await expect(check).toBeDisabled();
  const option = page
    .locator(".answers .option")
    .filter({ hasText: "xin chào" });
  await option.click();
  await expect(option).toHaveAttribute("aria-pressed", "true");
  await expect(option.locator(".number")).toHaveCSS("animation-name", "none");
  await expect(check).toBeEnabled();
  await expect(check).toBeInViewport({ ratio: 1 });
  await fit(390);
  await capture(page, "exercise-mobile");
  if (process.env.KINE_AXE === "1") {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveClass(/light/);
  await capture(page, "exercise-desktop");
  await page.goto("/dashboard");
  await expect(page.locator(".dashboard .banner")).toBeVisible();
  await capture(page, "dashboard-desktop");
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "Ôn & Luyện" })).toBeVisible();
  await page.goto("/vocabulary");
  const first = page.locator(".word-row").first();
  await expect(first).toBeVisible();
  for (const width of [1024, 768, 640, 320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await fit(width);
    for (const action of await first.locator("button").all()) {
      await expect(action).toBeInViewport({ ratio: 1 });
      const box = await action.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
  }
  await capture(page, "vocabulary-mobile");
});
