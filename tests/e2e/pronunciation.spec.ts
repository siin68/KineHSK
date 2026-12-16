import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mandarinClip } from "../../src/features/lesson/mandarin";

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  const results = page.getByRole("group", { name: "Chọn âm để xem góp ý" });
  await results.scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  const viewport = page.viewportSize()!;
  const panel = results.locator("../..");
  await page.setViewportSize({ width: viewport.width, height: 1300 });
  await panel.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await panel.screenshot({
    path:
      (process.env.KINE_SPEECH_IMAGES === "1"
        ? "docs/screenshots/"
        : "test-results/screens/") +
      "pronunciation-" +
      name +
      ".jpg",
    quality: 90,
    animations: "disabled",
  });
  await page.setViewportSize(viewport);
  if (process.env.KINE_AXE === "1") {
    const issues = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(issues.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]))
      .toEqual([]);
  }
}

async function read(page: Page, phrase: string, compact = false) {
  const path = mandarinClip(phrase)!;
  await page.evaluate(async (path) => {
    const ctx = new AudioContext();
    const buffer = await ctx.decodeAudioData(
      await (await fetch(path)).arrayBuffer(),
    );
    const track = ctx.createMediaStreamDestination();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(track);
    document.body.dataset.recorded = "no";
    source.onended = () => {
      document.body.dataset.recorded = "yes";
    };
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          await ctx.resume();
          source.start(ctx.currentTime + 0.14);
          return track.stream;
        },
      },
    });
  }, path);
  await page
    .getByRole("button", {
      name: (await page
        .getByRole("button", { name: "Đọc lại và chấm" })
        .isVisible())
        ? "Đọc lại và chấm"
        : compact
          ? "Ghi âm thử"
          : "Ghi âm",
      exact: true,
    })
    .click();
  await expect(page.locator("body")).toHaveAttribute("data-recorded", "yes");
  await page.getByRole("button", { name: "Dừng", exact: true }).click();
  await expect(
    page.getByRole("group", { name: "Chọn âm để xem góp ý" }),
  ).toBeVisible({ timeout: 25000 });
}
test("Vosk cục bộ nhận diện hai câu, chỉ âm thay thế, nghe lại và chấm thanh khi đọc từ", async ({
  page,
}) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
  await page.goto("/practice/speaking?lesson=gia-dinh");
  await expect(page.getByText("你家有几口人？", { exact: true })).toBeVisible();
  const toggle = page.getByRole("switch", { name: "Chấm phát âm tự động" });
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  const uploads: string[] = [];
  const reports: Record<string, unknown>[] = [];
  page.on("request", (req) => {
    if (
      req.url() === new URL("/api/v1/me/pronunciation", page.url()).href &&
      req.method() === "POST"
    ) {
      reports.push(req.postDataJSON());
      return;
    }
    if (
      req.method() !== "GET" ||
      new URL(req.url()).origin !== new URL(page.url()).origin
    )
      uploads.push(req.method() + " " + new URL(req.url()).pathname);
  });
  await toggle.click();
  await expect(page.getByText(/Đọc đúng câu hoặc từ mẫu/)).toBeVisible({
    timeout: 90000,
  });
  await read(page, "你家有几口人？");
  await expect(page.getByText("Khớp âm 6/6")).toBeVisible();
  await expect(page.getByText("Đang cập nhật Sổ tay…")).toHaveCount(0);
  await read(page, "我家有四口人。");
  await expect(page.getByText("Khớp âm 4/6")).toBeVisible();
  await expect(page.getByText(/Đã lưu để luyện lại/)).toHaveCount(2);
  await expect(page.getByText(/Máy nghe gần giống/).last()).toContainText("我");
  await page.getByRole("button", { name: "Nghe mình đọc" }).click();
  await expect(
    page.getByRole("button", { name: "Nghe mình đọc" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Chỗ cần sửa tiếp" }).click();
  await expect(page.getByText(/Máy nghe gần giống/).last()).toContainText("四");
  await capture(page, "word");
  await page.getByRole("button", { name: "Xóa bản ghi" }).click();
  await expect(page.getByText(/Khớp âm \d/)).toHaveCount(0);
  expect(uploads).toEqual([]);
  expect(reports).toHaveLength(2);
  for (const report of reports) {
    expect(Object.keys(report).sort()).toEqual([
      "requestId",
      "results",
      "revision",
      "source",
    ]);
    expect(JSON.stringify(report)).not.toContain("我家有四口人");
    for (const row of report.results as object[])
      expect(Object.keys(row).sort()).toEqual(["sound", "tone"]);
  }
  await page.goto("/memory/thanh-dieu");
  await page.getByText("Luyện phát âm từ này").click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.getByText(/Đọc đúng câu hoặc từ mẫu/)).toBeVisible({
    timeout: 35000,
  });
  await read(page, "骂", true);
  await expect(page.getByText(/Thử lại với thanh 1/)).toBeVisible();
  await expect(page.getByText(/Đã lưu để luyện lại/)).toBeVisible();
  await expect(page.getByText(/gần thanh 4/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Đọc lại và chấm" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 850 });
  await capture(page, "tone");
  await read(page, "妈", true);
  await expect(page.getByText("Khớp thanh 1/1")).toBeVisible();
  await expect(page.getByText(/Đọc đúng 1\/2/)).toBeVisible();
  await page.goto("/notebook?tab=speech");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(btn("Luyện lại 妈")).toBeVisible();
  await btn("Sai thanh").click();
  await expect(btn("Luyện lại 你")).toHaveCount(0);
  await btn("Sai âm").click();
  await expect(btn("Luyện lại 你")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 930 });
  await notebookImage(page, "queue");
  await btn("Luyện lại 你").click();
  await btn("Đọc trong câu").click();
  await expect(page.getByText(/Đọc đúng câu hoặc từ mẫu/)).toBeVisible({
    timeout: 35000,
  });
  await notebookImage(page, "sentence");
  // The server commits, then the connection drops before the response arrives.
  await page.route(
    "**/api/v1/me/pronunciation",
    async (route) => {
      const response = await route.fetch();
      expect(response.ok()).toBe(true);
      await route.abort();
    },
    { times: 1 },
  );
  await read(page, "你家有几口人？", true);
  await btn("Lưu lại kết quả").click();
  await expect(page.getByText("1/2 lượt đúng liên tiếp")).toBeVisible();
  await page.reload();
  await btn("Luyện lại 你").click();
  await expect(page.getByText("1/2 lượt đúng liên tiếp")).toBeVisible();
  await btn("Đọc trong câu").click();
  await expect(page.getByText(/Đọc đúng câu hoặc từ mẫu/)).toBeVisible({
    timeout: 35000,
  });
  await read(page, "你家有几口人？", true);
  await expect(page.getByText(/Bạn đã đọc đúng hai lần/)).toBeVisible();
  await toggle.click();
  await expect(page.getByText(/Khớp thanh \d/)).toHaveCount(0);
  await page.getByRole("link", { name: /Đã sửa/ }).click();
  await expect(btn("Luyện lại 你")).toBeVisible();
  await page.getByRole("link", { name: /Cần sửa/ }).click();
  await expect(btn("Luyện lại 你")).toHaveCount(0);
  await expect(btn("Luyện lại 几")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: "light" });
  await notebookImage(page, "wide");
  await btn("Luyện lại 妈").click();
  await expect(page.getByText("1/2 lượt đúng liên tiếp")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 850 });
  await toggle.click();
  await expect(page.getByText(/Đọc đúng câu hoặc từ mẫu/)).toBeVisible({
    timeout: 35000,
  });
  await read(page, "妈", true);
  await expect(page.getByText(/Bạn đã đọc đúng hai lần/)).toBeVisible();
  await page.getByRole("link", { name: /Đã sửa/ }).click();
  await expect(btn("Luyện lại 妈")).toBeVisible();
  await notebookImage(page, "fixed");
});

async function notebookImage(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({
    path:
      (process.env.KINE_NOTEBOOK_IMAGES === "1"
        ? "docs/screenshots/"
        : "test-results/screens/") +
      "notebook-" +
      name +
      ".jpg",
    quality: 88,
    animations: "disabled",
  });
  if (process.env.KINE_AXE === "1") {
    const a = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(a.violations.map((i) => [i.id, i.nodes.map((n) => n.target)]))
      .toEqual([]);
  }
}
test("Yêu thích từ ở thẻ và từ điển, học lại và bỏ thích sau khi tải lại", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
  const learn = page.getByRole("region", { name: "Học từ mới" });
  await learn.getByRole("button", { name: "Lưu từ yêu thích" }).click();
  await expect(learn.getByRole("button", { name: /Bỏ lưu/ })).toBeVisible();
  await page.goto("/dictionary?q=gongzuo");
  const row = page.locator(".line").filter({ hasText: "工作" }).first();
  await row.getByRole("button", { name: "Lưu từ yêu thích" }).click();
  await expect(row.getByRole("button", { name: /Bỏ lưu/ })).toBeVisible();
  await page.goto("/notebook");
  await expect(page.getByText("工作", { exact: true })).toBeVisible();
  await expect(page.getByText("你好", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Học từ yêu thích" }).click();
  const deck = page.getByRole("region", { name: "Học từ yêu thích" });
  await expect(deck).toBeVisible();
  await notebookImage(page, "favorites");
  await deck.getByRole("button", { name: /Hiện nghĩa/ }).click();
  await deck.getByRole("button", { name: "Đã nhớ" }).click();
  await expect(deck.getByText("2 / 2")).toBeVisible();
  await deck.getByRole("button", { name: "Danh sách" }).click();
  const section = page
    .locator("section.panel")
    .filter({ has: page.getByText("工作", { exact: true }) })
    .last();
  await section
    .getByRole("textbox", { name: "Ghi chú" })
    .fill("Ôn trước giờ làm");
  await section.getByRole("button", { name: "Lưu ghi chú" }).click();
  await expect(page.getByText("Đã lưu ghi chú")).toBeVisible();
  const unsave = row.getByRole("button", { name: /Bỏ lưu/ });
  const dialog = page.waitForEvent("dialog");
  await Promise.all([
    unsave.click(),
    dialog.then(async (d) => {
      expect(d.message()).toContain("ghi chú");
      await d.dismiss();
    }),
  ]);
  await page.reload();
  await expect(section.getByRole("textbox", { name: "Ghi chú" })).toHaveValue(
    "Ôn trước giờ làm",
  );
  page.once("dialog", (d) => d.accept());
  await row.getByRole("button", { name: /Bỏ lưu/ }).click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("你好", { exact: true })).toBeVisible();
  await expect(row).toHaveCount(0);
});
