import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { db } from "../../src/server/repositories/db";

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({
    path:
      (process.env.KINE_MEMORY_IMAGES === "1"
        ? "docs/screenshots/"
        : "test-results/screens/") +
      "memory-" +
      name +
      ".jpg",
    quality: 89,
    animations: "disabled",
    fullPage: true,
  });
  if (process.env.KINE_AXE === "1") {
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(
        audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        name,
      )
      .toEqual([]);
  }
}
test("Nhớ từ, tự nói, vận dụng và ôn câu theo lịch", async ({ page }) => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Chỉ chạy với DB test");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.getByRole("link", { name: /Nhớ từ, nói câu/ }).click();
  await expect(page.getByText("nǐ hǎo ·", { exact: true })).toBeVisible();
  await capture(page, "listen");
  const sound = page.waitForResponse(
    (r) => r.url().includes("/audio/zh-v1/") && r.ok(),
  );
  await button("Nghe mẫu · Nghe phát âm").click();
  await sound;
  await button("Từ tiếp theo").click();
  await expect(page.getByText("Tôi tên Tiểu Minh.")).toBeVisible();
  await button("Từ tiếp theo").click();
  await button("Bắt đầu nhớ từ").click();
  const input = page.getByRole("textbox");
  await expect(input).toBeVisible();
  await expect(page.locator("main")).not.toContainText("你好");
  await page.setViewportSize({ width: 320, height: 760 });
  await capture(page, "recall");
  await input.fill("nihao");
  const response = page.waitForResponse((r) => r.url().endsWith("/me/memory"));
  await input.press("Enter");
  const { data } = await (await response).json();
  await expect(page.getByText(/Đúng từ rồi/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Đúng từ rồi/)).toBeVisible();
  await button("Câu tiếp theo").click();
  await input.fill("wrong");
  await button("Kiểm tra").click();
  await expect(page.getByText(/Chưa khớp/)).toBeVisible();
  await button("Câu tiếp theo").click();
  await input.fill("你");
  await button("Kiểm tra").click();
  await button("Bắt đầu nói câu").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator("main")).not.toContainText("你好");
  await capture(page, "speak");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "mediaDevices", { value: undefined }),
  );
  await button("Ghi âm thử").click();
  await expect(page.getByText(/Chưa dùng được micro/)).toBeVisible();
  await button("Đối chiếu câu mẫu").click();
  await expect(page.locator("main")).toContainText("你好");
  await button("Che mẫu, nói lại").click();
  await expect(page.locator("main")).not.toContainText("你好");
  await button("Tự nói được").click();
  await expect(page.getByText(/Nói trọn câu · 2/)).toBeVisible();
  await button("Gợi ý từ").click();
  await button("Đối chiếu câu mẫu").click();
  await expect(button("Tự nói được")).toHaveCount(0);
  await capture(page, "compare");
  await button("Cần gợi ý").click();
  await expect(page.getByText(/Nói trọn câu · 3/)).toBeVisible();
  await button("Đối chiếu câu mẫu").click();
  await button("Chưa nói được").click();
  await expect(page.getByText(/giới thiệu tên của mình/)).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.getByText("Gợi ý cách đặt câu").click();
  await expect(page.getByText("Wǒ jiào…", { exact: true })).toBeVisible();
  await capture(page, "apply");
  await button("Xem kết quả nhóm").click();
  await expect(page.getByText("2/3", { exact: true })).toBeVisible();
  await expect(page.getByText(/Ôn câu sớm nhất/)).toBeVisible();
  await capture(page, "summary");
  await button("Ôn lại từ khó").click();
  await expect(page.getByText(/Nghe và nhắc lại · 1\/2/)).toBeVisible();
  await page.goto("/progress");
  await expect(page.getByText("Điền đúng 2/3 lượt")).toBeVisible();
  await expect(page.getByText("Tự nói được 1/3 lượt")).toBeVisible();
  const event = await db.activityEvent.findUniqueOrThrow({
    where: { id: data.recallId },
  });
  await db.reviewCard.update({
    where: {
      userId_senseId_direction: {
        userId: event.userId,
        senseId: event.subject!,
        direction: "SAY",
      },
    },
    data: { dueAt: new Date(0) },
  });
  await page.goto("/review");
  await expect(page.getByText(/FSRS · Nói trọn câu/)).toBeVisible();
  await expect(page.locator(".task")).not.toContainText("你好");
  await button("Lật thẻ · Space").click();
  await expect(page.locator(".task")).toContainText("你好");
  await page.getByRole("button", { name: /3 · Nhớ/ }).click();
  await expect(page.getByText(/Đã ôn 1/)).toBeVisible();
});
test.afterAll(async () => {
  await db.$disconnect();
});

test("Đi hết ba nhóm, đối chiếu bản ghi cục bộ và chuyển sang bài tập", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
  await page.goto("/memory/f02");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.getByText("Nhóm 1/3")).toBeVisible();
  await page.evaluate(() => {
    const audio = new AudioContext();
    const dest = audio.createMediaStreamDestination();
    const tone = audio.createOscillator();
    tone.connect(dest);
    tone.start();
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: async () => dest.stream },
    });
  });
  for (const [i, n] of [3, 3, 4].entries()) {
    await expect(page.getByText("Nhóm " + (i + 1) + "/3")).toBeVisible();
    for (let j = 1; j < n; j++) await button("Từ tiếp theo").click();
    await button("Bắt đầu nhớ từ").click();
    for (let j = 0; j < n; j++) {
      await button("Chưa nhớ").click();
      await button(j === n - 1 ? "Bắt đầu nói câu" : "Câu tiếp theo").click();
    }
    for (let j = 0; j < n; j++) {
      const record = i === 0 && j === 0;
      if (record) {
        await button("Ghi âm thử").click();
        await button("Dừng").click();
        await expect(page.locator("main audio")).toHaveAttribute(
          "src",
          /^blob:/,
        );
      }
      await button("Đối chiếu câu mẫu").click();
      if (record) {
        await expect(page.locator("main audio")).toBeVisible();
        await button("Xóa bản ghi").click();
        await expect(page.locator("main audio")).toHaveCount(0);
      }
      await button("Cần gợi ý").click();
    }
    await page.getByText("Gợi ý cách đặt câu").click();
    if (i === 1)
      await expect(page.getByText("今天晚上…上夜班？")).toBeVisible();
    await button("Xem kết quả nhóm").click();
    if (i < 2) await button("Học nhóm tiếp").click();
  }
  await button("Làm bài tập").click();
  await expect(page).toHaveURL(/session\//);
});
