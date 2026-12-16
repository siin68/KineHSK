import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import lessons from "../../content/lessons.json";

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({
    path:
      (process.env.KINE_ADVANCE_IMAGES === "1"
        ? "docs/screenshots/"
        : "test-results/screens/") +
      "advance-" +
      name +
      ".jpg",
    quality: 86,
    animations: "disabled",
  });
  if (process.env.KINE_AXE === "1") {
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  }
}

async function guest(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
}

test("Học vượt từ bài dở, lưu sau khi tải lại, dừng ở lần sai thứ ba và thử lại", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await guest(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Làm bài tập").click();
  await button("Bỏ qua").click();
  await button("Tiếp tục").click();
  await expect(page.getByText(/· 2\/12/)).toBeVisible();
  const old = page.url();
  await capture(page, "entry");
  await button("Học vượt").click();
  await expect(page.getByText("10 từ · 10 câu")).toBeVisible();
  await capture(page, "preview");
  await button("Bắt đầu học vượt").click();
  const skip = button("Bỏ qua (+1 sai)");
  await skip.click();
  await expect(page.getByText("Sai 1/3")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Câu 2 / 10")).toBeVisible();
  await skip.click();
  await expect(page.getByText("Sai 2/3")).toBeVisible();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await capture(page, "question");
  await skip.click();
  await expect(page.getByText("Cần ôn thêm một chút")).toBeVisible();
  await expect(page.getByText("Đã bỏ qua")).toHaveCount(3);
  await capture(page, "retry");
  await page.getByRole("link", { name: "Quay lại câu 2" }).last().click();
  await expect(page).toHaveURL(old);
  await expect(page.getByText(/· 2\/12/)).toBeVisible();
  await button("Học vượt").click();
  await button("Thử lại từ đầu").click();
  for (let i = 0; i < 10; i++) {
    await expect(
      page.getByText("Câu " + (i + 1) + " / 10", { exact: true }),
    ).toBeVisible();
    if (i < 2) {
      await skip.click();
      continue;
    }
    const h1 = page.getByRole("heading", { level: 1 });
    const title = await h1.innerText();
    const task = page.locator(".task");
    const cue = await task.locator('[lang="zh-Hans"], [lang="vi"]').innerText();
    const w = lessons[0].words.find(
      (w) => w.simplified === cue || w.meaningVi === cue,
    )!;
    const choice = title.includes("Chọn cách đọc")
      ? w.pinyin
      : title.includes("Chọn chữ Hán")
        ? w.simplified
        : w.meaningVi;
    const reading = task.locator('[lang="zh-Latn"]');
    if (title.includes("Chọn nghĩa")) {
      await expect(reading).toBeHidden();
      await task.getByRole("button", { name: /Lật xem Pinyin/ }).click();
      await expect(reading).toHaveText(w.pinyin);
      await expect(reading).toBeVisible();
    } else await expect(reading).toHaveCount(0);
    await page
      .getByRole("group", { name: "Chọn đáp án" })
      .getByText(choice, { exact: true })
      .click();
  }
  await expect(page.getByText("Đã vượt Đời sống · Chặng 1")).toBeVisible();
  await expect(page.getByText("8 đúng")).toBeVisible();
  await capture(page, "passed");
  await page.reload();
  await page.getByRole("link", { name: "Học Đời sống · Chặng 2" }).click();
  await expect(page).toHaveURL(/learn\/thoi-tiet/);
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Vào bài học" })).toHaveAttribute(
    "href",
    "/learn/thoi-tiet",
  );
  await page.goto("/learn?track=daily");
  await expect(page.getByRole("link", { name: /Chặng 2/ })).toHaveAttribute(
    "aria-current",
    "step",
  );
  await page.getByRole("link", { name: /Chặng 1/ }).click();
  await expect(page.getByText(/Đã vượt/)).toBeVisible();
  await page.goto("/advance/thoi-tiet");
  await expect(page.getByText("20 từ · 20 câu")).toBeVisible();
});
test("Phân cấp HSK và chặng nhà máy, không tạo lượt ở cấp cuối", async ({
  page,
}) => {
  await guest(page);
  await page.goto("/learn?track=hsk");
  await expect(
    page.getByRole("link", { name: "HSK 1", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("0 / 6 bài")).toBeVisible();
  await page.getByRole("link", { name: "HSK 2", exact: true }).click();
  await page.getByRole("link", { name: "Học vượt", exact: true }).click();
  await expect(page.getByText("70 từ · 70 câu")).toBeVisible();
  await capture(page, "hsk-wide");
  await page.goto("/learn?track=factory&level=2");
  await expect(page.getByText("0 / 2 bài")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 660 });
  await capture(page, "factory-320");
  await page.getByRole("link", { name: /Chặng 4/ }).click();
  await expect(page.getByText("Nhà máy · Chặng 4")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Học vượt", exact: true }),
  ).toHaveCount(0);
});
