import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function capture(page: Page, tag: string) {
  if (process.env.KINE_SCREENSHOTS === "1")
    await page.screenshot({
      path: "docs/screenshots/state-" + tag + ".jpg",
      type: "jpeg",
      quality: 80,
      animations: "disabled",
    });
}
export async function guest(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
}
export async function register(page: Page) {
  const email = crypto.randomUUID() + "@test.invalid";
  await page.goto("/register");
  await page.getByLabel("Tên hiển thị").fill("Minh");
  await page.getByLabel("Email").fill(email);
  await page.locator('input[type="password"]').fill("test-password-123");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await page.getByText("Đã lưu, tiếp tục").click();
  await expect(page).toHaveURL(/\/onboarding$/);
  return email;
}
test("Lật chữ xem Pinyin trong bài đầu vào và ẩn khi hỏi cách đọc", async ({
  page,
}) => {
  await register(page);
  const forward = page.getByRole("button", { name: "Tiếp tục", exact: true });
  await forward.click();
  await page.getByText("Đã biết Pinyin", { exact: true }).click();
  await forward.click();
  await page.getByRole("button", { name: "Làm bài kiểm tra" }).click();
  const task = page.locator(".task");
  const go = (n: number) =>
    page.getByRole("button", { name: "Câu " + n, exact: true }).click();
  await expect(task.getByText("Chọn nghĩa phù hợp")).toBeVisible();
  let index = 1;
  while (index < 3 && (await task.locator(".han").innerText()) !== "你好") {
    await go(++index);
    await expect(page.getByText("· " + index + "/12")).toBeVisible();
  }
  const word = task.getByText("你好", { exact: true });
  const reading = task.locator('[lang="zh-Latn"]');
  const flip = task.getByRole("button");
  await expect(word).toBeVisible();
  await expect(reading).toBeHidden();
  await flip.press("Enter");
  await expect(reading).toBeVisible();
  await expect(flip).toHaveAccessibleName(/nǐ hǎo.*Lật về chữ Hán/);
  await flip.press("Space");
  await expect(word).toBeVisible();
  await flip.click();
  await expect(reading).toBeVisible();
  await page.reload();
  await expect(word).toBeVisible();
  await expect(reading).toBeHidden();
  for (const [width, height, theme] of [
    [1440, 960, "dark"],
    [390, 844, "light"],
    [320, 660, "dark"],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator("html")).toHaveClass(new RegExp(theme));
    await page.evaluate(() => document.fonts.ready);
    await expect(flip).toHaveAccessibleName(/你好.*Lật xem Pinyin/);
    const top = (await page.locator(".answers").boundingBox())!.y;
    await capture(page, "placement-" + width);
    await word.click();
    await expect(word).toBeHidden();
    await expect(reading).toHaveText("nǐ hǎo");
    await expect(reading).toBeVisible();
    await capture(page, "placement-pinyin-" + width);
    expect((await page.locator(".answers").boundingBox())!.y).toBeCloseTo(top);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await reading.click();
    await expect(word).toBeVisible();
    await expect(reading).toBeHidden();
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await flip.click();
  await expect(reading).toBeVisible();
  await go(index === 1 ? 2 : 1);
  await expect(word).toHaveCount(0);
  await expect(reading).toBeHidden();
  await go(index);
  await expect(word).toBeVisible();
  await expect(reading).toBeHidden();
  await expect(page.locator(".option[aria-pressed=true]")).toHaveCount(0);
  await go(4);
  await expect(task.getByText("Chọn cách đọc đúng")).toBeVisible();
  await expect(flip).toHaveCount(0);
  await expect(reading).toHaveCount(0);
});
test("Khách học, tải lại, ôn và hoàn tác", async ({ page }) => {
  await guest(page);
  await page.getByRole("button", { name: "Làm bài tập" }).click();
  await expect(page).toHaveURL(/session/);
  const reading = page.locator('.task [lang="zh-Latn"]');
  await expect(reading).toBeHidden();
  await page.locator(".task button").click();
  await expect(reading).toBeVisible();
  await page.locator("button.option").filter({ hasText: "tôi" }).click();
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Bạn đã trả lời tôi" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await expect(reading).toBeHidden();
  await page.locator("button.option").filter({ hasText: "tôi" }).click();
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(page.getByText(/· 2\/12/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/· 2\/12/)).toBeVisible();
  for (let i = 2; i <= 12; i++) {
    await page.getByRole("button", { name: "Bỏ qua" }).click();
    await page
      .getByRole("button", { name: i === 12 ? "Hoàn thành" : "Tiếp tục" })
      .click();
  }
  await expect(page).toHaveURL(/result/);
  const review = page
    .locator("details")
    .filter({ hasText: "Bạn đã trả lời tôi" });
  await expect(review.getByText(/nǐ hǎo/)).toBeHidden();
  await review.getByRole("button", { name: /Lật xem Pinyin/ }).click();
  await expect(review.getByText("nǐ hǎo", { exact: true })).toBeVisible();
  await expect(page.getByText("Bạn đã trả lời tôi")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ôn câu sai" })).toBeVisible();
  if (process.env.KINE_PLAN_IMAGES === "1") {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: "docs/screenshots/plan-result-mobile.jpg",
      animations: "disabled",
      quality: 86,
    });
  }
  await page.getByText("Ôn thẻ", { exact: true }).click();
  await expect(page.getByText(/Lật thẻ/)).toBeVisible();
  await page.keyboard.press("Space");
  await page.getByText(/3 · Nhớ/).waitFor();
  await page.keyboard.press("3");
  await expect(page.getByText(/Đã ôn 1/)).toBeVisible();
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.getByText(/Đã ôn 0/)).toBeVisible();
});
test("Đăng ký, mục tiêu, lưu, quyền và đăng xuất", async ({ page }) => {
  const email = await register(page);
  await page.getByText("Đi làm", { exact: true }).click();
  await page.getByText("Tiếp tục", { exact: true }).click();
  await page.getByText("30 phút", { exact: true }).click();
  await page.getByText("Đã biết Pinyin", { exact: true }).click();
  await page.getByText("Tiếp tục", { exact: true }).click();
  await expect(page.getByText("Bỏ qua", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByText("Bỏ qua", { exact: true }).click();
  await page.getByText("Bắt đầu học", { exact: true }).click();
  await expect(page.getByText("/ 30 phút", { exact: false })).toBeVisible();
  const res = await page.request.get("/api/v1/admin/coverage");
  expect(res.status()).toBe(403);
  expect(
    (
      await page.request.post("/api/v1/attempts", { data: { lessonId: "f01" } })
    ).status(),
  ).toBe(403);
  await page.goto("/dictionary?q=gongzuo");
  await expect(page.getByText("工作", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lưu từ" }).first().click();
  await expect(
    page.getByRole("button", { name: "Bỏ lưu" }).first(),
  ).toBeVisible();
  await page.goto("/notebook");
  await expect(page.getByText("工作", { exact: true })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.locator("aside").getByText("Đăng xuất").click();
  await expect(page).toHaveURL("http://localhost:3100/");
  expect((await page.request.get("/api/v1/me/dashboard")).status()).toBe(401);
  await page.goto("/login?next=/dictionary");
  await page.getByLabel("Email").fill(email);
  await page.locator('input[type="password"]').fill("test-password-123");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/dictionary/);
});
test("360px, sáng tối, nét viết, không có mic hoặc giọng đọc", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: () => Promise.reject(Error("denied")) },
    });
    if (window.speechSynthesis) window.speechSynthesis.getVoices = () => [];
  });
  await guest(page);
  await page.getByLabel("Đổi giao diện sáng tối").click();
  await page.goto("/practice/writing?char=你");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator(".writer svg path").first()).toBeAttached();
  await page.getByRole("button", { name: "Từng nét" }).click();
  await expect(
    page.getByText(/1 \/ 7 nét/).filter({ visible: true }),
  ).toBeVisible();
  await page.goto("/practice/speaking");
  await page.getByRole("button", { name: "Ghi âm" }).click();
  await expect(page.getByText(/Chưa dùng được micro/)).toBeVisible();
  await capture(page, "microphone-denied");
  // Even the bundled clip is unavailable here. Keep the fallback usable.
  await page.route("**/audio/zh-v1/*.mp3", (route) => route.abort());
  await page.getByLabel("Nghe phát âm").first().click();
  await expect(page.getByText(/Chưa phát được âm thanh/)).toBeVisible();
  await page.unroute("**/audio/zh-v1/*.mp3");
  for (const path of [
    "/dashboard",
    "/learn",
    "/learn/f01",
    "/hanzi",
    "/vocabulary",
    "/notebook",
    "/review",
    "/settings",
    "/progress",
    "/exams",
    "/dialogues",
    "/practice/reading",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1 }).first(),
      path,
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(360);
  }
});
test("Hàng đợi khi mất mạng", async ({ page, context }) => {
  await guest(page);
  await page.getByRole("button", { name: "Làm bài tập" }).click();
  await page.locator("button.option").first().click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(page.getByText(/Mất mạng/)).toBeVisible();
  await capture(page, "sync-offline");
  await expect(page.locator("[role=alert]").first()).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole("button", { name: "Tiếp tục" })).toBeVisible();
});
test("Axe trang chủ", async ({ page }) => {
  await page.goto("/");
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    axe.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
});
test("HSK 2.0, nâng cấp phiên khách và giữ từ", async ({ page }) => {
  await guest(page);
  await page.goto("/learn?track=hsk&standard=legacy&level=6");
  await expect(
    page.getByRole("heading", { name: /HSK 2.0 · Cấp 6/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Lưu từ" }).first().click();
  await expect(page.getByRole("button", { name: "Bỏ lưu" })).toHaveCount(1);
  await register(page);
  await page.goto("/learn?track=hsk&standard=legacy&level=6");
  await expect(page.getByRole("button", { name: "Bỏ lưu" })).toHaveCount(1);
});
test("Tự lưu bài thi, cờ sau tải lại và nộp một lần", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await guest(page);
  await page.goto("/exams");
  await page.getByRole("button", { name: "Thi có giờ" }).first().click();
  const option = page.locator("button.option").first();
  await option.click();
  await expect(page.getByText("Đã lưu đáp án")).toBeVisible();
  await page.getByRole("button", { name: "Đánh dấu" }).click();
  await expect(page.getByRole("button", { name: "Đánh dấu" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByLabel("Câu 1", { exact: true }),
  ).toHaveAccessibleDescription("Đã trả lời, đã đánh dấu");
  await expect(page.getByLabel("Câu 1", { exact: true })).toContainText("⚑");
  await page.reload();
  await expect(option).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Câu 1", { exact: true })).toContainText("⚑");
  await expect(page.getByRole("button", { name: "Đánh dấu" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Tiếp tục" })).toBeInViewport({
    ratio: 1,
  });
  if (process.env.KINE_AXE === "1") {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  }
  if (process.env.KINE_UI_IMAGES === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page
      .locator(".task-landscape")
      .evaluate((el) => (el as HTMLImageElement).decode());
    await page.screenshot({
      path: "docs/screenshots/polish-exam-mobile.jpg",
      quality: 85,
      animations: "disabled",
    });
  }
  await expect(page.getByText("Chính xác!")).toHaveCount(0);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page).toHaveURL(/result$/);
  await expect(page.getByText("Xem lại đáp án")).toBeVisible();
});
test("Đọc bài tải xuống khi ngoại tuyến", async ({ page, context }) => {
  await guest(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page
    .getByRole("button", { name: "Tải bài để đọc ngoại tuyến" })
    .click();
  await expect(page.getByText("Đã lưu bản đọc ngoại tuyến")).toBeVisible();
  await context.setOffline(true);
  await page.goto("/learn/chao-hoi");
  await page.locator("#saved details summary").first().click();
  await expect(page.locator("#saved details p").first()).toContainText("你好");
  await capture(page, "offline-library");
  await context.setOffline(false);
});
test("Đo cao độ với tín hiệu thử cục bộ, xóa bản ghi và tự đánh giá bản dịch", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          const ctx = new AudioContext(),
            out = ctx.createMediaStreamDestination(),
            osc = ctx.createOscillator();
          osc.frequency.value = 200;
          osc.connect(out);
          osc.start();
          await ctx.resume();
          return out.stream;
        },
      },
    });
  });
  await guest(page);
  await page.goto("/practice/speaking");
  await page.getByRole("button", { name: "Ghi âm" }).click();
  const stop = page.getByRole("button", { name: "Dừng", exact: true });
  await expect(stop).toBeVisible();
  // Let MediaRecorder accumulate a full voiced sample for the pitch analysis.
  await page.waitForTimeout(700);
  await stop.click();
  await page.getByRole("button", { name: "Xem đường cao độ" }).click();
  await expect(page.getByText(/Cao độ ước tính/)).toBeVisible();
  await capture(page, "pitch");
  await page.getByRole("button", { name: "Xóa bản ghi" }).click();
  await expect(page.locator("audio")).toHaveCount(0);
  await page.goto("/practice/reading?lesson=lap-luan");
  await page
    .getByLabel("Bản dịch của bạn")
    .fill("Giới hạn của nghiên cứu cho biết điều kiện áp dụng kết luận.");
  await page.getByRole("button", { name: "Đối chiếu bản dịch" }).click();
  await page.getByText("Đúng ý chính", { exact: true }).click();
  await expect(page.getByText(/Đã lưu tự đánh giá/)).toBeVisible();
});
test("Tải thẻ ngoại tuyến và đồng bộ đúng một lượt", async ({
  page,
  context,
}) => {
  await guest(page);
  await page.getByRole("button", { name: "Thêm vào ôn tập" }).first().click();
  await expect(
    page.getByRole("button", { name: "Đã thêm", exact: true }),
  ).toBeVisible();
  await page.goto("/review");
  await page.getByRole("button", { name: "Tải thẻ để ôn ngoại tuyến" }).click();
  await expect(page.getByText(/Đã tải 10 thẻ/)).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.goto("/review");
  await page.getByRole("button", { name: "Lật thẻ" }).click();
  await page.getByRole("button", { name: "Nhớ", exact: true }).click();
  await expect(page.getByRole("button", { name: "Lật thẻ" })).toBeVisible();
  await context.setOffline(false);
  const result = page.waitForResponse((r) => r.url().endsWith("/rate"));
  await page.goto("/review");
  expect((await result).status()).toBe(200);
  await expect(page.getByText(/Còn 9 thẻ/)).toBeVisible();
  const backup = await (await page.request.get("/api/v1/me/export")).json();
  expect(
    backup.data.cards.flatMap((c: { logs: unknown[] }) => c.logs),
  ).toHaveLength(1);
});
test("Trạng thái trống, đợi phản hồi và lỗi đăng nhập", async ({ page }) => {
  await page.goto("/login");
  let resume!: () => void;
  const gate = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/api/auth/callback/credentials*", async (r) => {
    await gate;
    await r.continue();
  });
  await page
    .getByLabel("Email")
    .fill("qa-" + crypto.randomUUID() + "@test.invalid");
  await page.locator("input[type=password]").fill("intentionally-incorrect");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByText("Đang xử lý…")).toBeVisible();
  try {
    await capture(page, "login-pending");
  } finally {
    resume();
  }
  await expect(page.getByText(/Chưa thể xác thực/)).toBeVisible();
  await capture(page, "login-invalid");
  await page.unroute("**/api/auth/callback/credentials*");
  await guest(page);
  await page.goto("/notebook");
  await expect(page.getByText(/Chưa có từ phù hợp/)).toBeVisible();
  await capture(page, "empty-notebook");
  await page.goto("/review");
  await expect(page.getByText(/Chưa có thẻ đến hạn/)).toBeVisible();
  await capture(page, "empty-review");
});
