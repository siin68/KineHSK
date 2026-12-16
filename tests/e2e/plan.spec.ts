import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function capture(page: Page, name: string) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images)
        .filter(
          (el) =>
            el.offsetWidth && el.getBoundingClientRect().top < innerHeight,
        )
        .map((el) => el.decode()),
    );
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({
    path:
      (process.env.KINE_PLAN_IMAGES === "1"
        ? "docs/screenshots/"
        : "test-results/screens/") +
      "plan-" +
      name +
      ".jpg",
    quality: 86,
    animations: "disabled",
  });
}

async function checkA11y(page: Page) {
  if (process.env.KINE_AXE !== "1") return;
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
}

async function start(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
}

test("Chọn nhiều mục tiêu, lưu nháp và điều chỉnh lộ trình ưu tiên", async ({
  page,
}) => {
  await start(page);
  await page.goto("/onboarding");
  const pick = (name: string) =>
    page
      .getByRole("group", { name: "Mục tiêu học" })
      .getByRole("button", { name: new RegExp("^" + name) });
  const forward = page.getByRole("button", { name: "Tiếp tục" });
  await pick("Giao tiếp").click();
  await expect(forward).toBeDisabled();
  await pick("Giao tiếp").click();
  await pick("Thi HSK").click();
  await pick("Nhà máy").click();
  await expect(page.getByText("Đã chọn 3 mục tiêu")).toBeVisible();
  await page.emulateMedia({ colorScheme: "light" });
  await capture(page, "setup-wide");
  await page.setViewportSize({ width: 320, height: 660 });
  await expect(forward).toBeInViewport({ ratio: 1 });
  await capture(page, "setup-small");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(forward).toBeInViewport({ ratio: 1 });
  await capture(page, "setup-mobile");
  await forward.click();
  await page.getByText("Đã biết Pinyin", { exact: true }).click();
  await forward.click();
  await page.getByRole("button", { name: "Bỏ qua" }).click();
  await page.getByRole("button", { name: /Nhà máy/ }).click();
  await page.getByRole("button", { name: "Lưu và thoát" }).click();
  await expect(page).toHaveURL(/dashboard$/);
  await page.goto("/onboarding");
  await expect(page.getByRole("button", { name: /Nhà máy/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Bắt đầu học" }).click();
  const plan = page.getByRole("region", { name: "Kế hoạch của bạn" });
  await expect(plan.locator('a[href^="/learn/"]')).toHaveCount(3);
  await expect(page.getByRole("link", { name: "Vào bài học" })).toHaveAttribute(
    "href",
    "/learn/f01",
  );
  await capture(page, "home-mobile");
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveClass(/light/);
  await capture(page, "home-wide");
  await plan.scrollIntoViewIfNeeded();
  await capture(page, "paths-wide");
  await plan.getByText("Chỉnh sửa").click();
  await pick("Thi HSK").click();
  await pick("Đi làm").click();
  await page.getByRole("button", { name: "Lưu cài đặt" }).click();
  await expect(page.getByText("Đã lưu cài đặt").first()).toBeVisible();
  await page.reload();
  await expect(pick("Đi làm")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/dashboard");
  await expect(plan.getByText("Đi làm")).toBeVisible();
  await expect(plan.getByText("Thi HSK")).toHaveCount(0);
});

test("Thẻ hai chiều và ôn riêng từ khó, không tự chấm điểm", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  const panel = page.getByRole("region", { name: "Học từ mới" });
  const button = (name: string) =>
    panel.getByRole("button", { name: new RegExp(name) });
  await button("Ẩn Pinyin").click();
  await expect(panel.getByText("nǐ hǎo")).toHaveCount(0);
  await button("Chữ → Nghĩa").click();
  await expect(panel.getByText("你好")).toHaveCount(0);
  await button("Hiện chữ").click();
  await expect(panel.getByText("你好")).toBeVisible();
  await expect(panel.getByText("nǐ hǎo")).toBeVisible();
  await capture(page, "recall-mobile");
  await checkA11y(page);
  await button("Cần ôn").click();
  await button("Nghĩa → Chữ").click();
  await button("Danh sách").click();
  await expect(panel.getByText("我", { exact: true })).toBeVisible();
  await button("Thẻ lật").click();
  await expect(panel.getByText("2 / 10")).toBeVisible();
  for (let i = 1; i < 10; i++) {
    await button("Hiện nghĩa").click();
    await button("Đã nhớ").click();
  }
  await expect(panel.getByText("Bạn tự nhớ được 9/10 từ")).toBeVisible();
  await button("Thêm vào ôn tập").click();
  await expect(button("Đã thêm")).toBeVisible();
  await button("Ôn lại 1 từ").click();
  await expect(panel.getByText("1 / 1")).toBeVisible();
  await button("Hiện nghĩa").click();
  await button("Đã nhớ").click();
  await expect(panel.getByText("Bạn tự nhớ được 1/1 từ")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("1 thẻ đang chờ bạn ôn.")).toBeVisible();
  await expect(page.getByText("0/3 bài")).toBeVisible();
});
