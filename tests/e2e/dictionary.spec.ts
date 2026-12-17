import { test, expect, type Page, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const water = [
  [
    [5, 1],
    [5, 9],
    [4, 8],
  ],
  [
    [1, 4],
    [4, 4],
    [3, 6],
    [1, 8],
  ],
  [
    [9, 2],
    [6, 5],
  ],
  [
    [5, 4],
    [7, 7],
    [9, 8],
  ],
];
const box = [
  [
    [2, 2],
    [2, 8],
  ],
  [
    [2, 2],
    [8, 2],
    [8, 8],
  ],
  [
    [2, 8],
    [8, 8],
  ],
];

async function guest(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Học thử ngay" }).click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
}

async function screenshot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (process.env.KINE_DICTIONARY_IMAGES === "1")
    await page.screenshot({
      path: "docs/screenshots/dictionary-" + name + ".jpg",
      quality: 86,
      animations: "disabled",
    });
  if (process.env.KINE_AXE === "1") {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
      [],
    );
  }
}

async function trace(
  page: Page,
  pad: Locator,
  stroke: number[][],
  touch = false,
) {
  await pad.scrollIntoViewIfNeeded();
  const bounds = (await pad.boundingBox())!;
  const points = stroke.map(([x, y]) => ({
    x: bounds.x + (x * bounds.width) / 10,
    y: bounds.y + (y * bounds.height) / 10,
  }));
  if (touch) {
    const client = await page.context().newCDPSession(page);
    for (const [i, p] of points.entries())
      await client.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [p],
      });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await client.detach();
  } else {
    await page.mouse.move(points[0].x, points[0].y);
    await page.mouse.down();
    for (const p of points.slice(1))
      await page.mouse.move(p.x, p.y, { steps: 6 });
    await page.mouse.up();
  }
}
test("Viết tay từng nét, lùi nét, ghép chữ và tra CVDICT không gửi nét lên máy chủ", async ({
  page,
}) => {
  await guest(page);
  const fetches: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("handwriting-v1.bin")) fetches.push(r.url());
  });
  await page.goto("/dictionary");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  expect(fetches).toHaveLength(0);
  await button("Viết tay").click();
  const board = page.getByRole("dialog");
  const pad = board.getByRole("img", { name: "Ô viết chữ Hán" });
  const matches = board.getByRole("group", { name: "Chữ gợi ý" });
  await expect(button("Tra từ")).toBeDisabled();
  await expect(board.getByText("Gợi ý sẽ thay đổi sau mỗi nét.")).toBeVisible();
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") writes.push(r.method());
  });
  const history: string[] = [];
  for (const [i, line] of water.entries()) {
    await trace(page, pad, line);
    await expect(
      board.getByText(new RegExp("^" + (i + 1) + " nét ·")),
    ).toBeVisible();
    history.push(await matches.innerText());
  }
  expect(new Set(history).size).toBe(water.length);
  await expect(matches.getByRole("button").first()).toHaveText("水");
  await screenshot(page, "ink-desktop");
  await button("Lùi một nét").click();
  expect(await matches.innerText()).toEqual(history[2]);
  await trace(page, pad, water[3]);
  await button("水").click();
  await expect(matches).toHaveCount(0);
  for (const line of box) await trace(page, pad, line);
  await button("口").click();
  await expect(board.locator("output")).toHaveText("水口");
  await button("Xóa chữ cuối").click();
  await expect(board.locator("output")).toHaveText("水");
  await trace(page, pad, water[0]);
  await button("Xóa bảng").click();
  await expect(matches).toHaveCount(0);
  expect(writes).toEqual([]);
  await button("Tra từ").click();
  await expect(page.getByRole("searchbox", { name: "Tra từ" })).toHaveValue(
    "水",
  );
  await expect(page.getByRole("region", { name: "Từ điển mở" })).toBeVisible();
  await button("Viết tay").click();
  await page.keyboard.press("Escape");
  await expect(board).not.toBeVisible();
  expect(fetches).toHaveLength(1);
  const input = page.getByRole("searchbox", { name: "Tra từ" });
  await input.fill("tu lanh");
  const results = page.getByRole("region", { name: "Từ điển mở" });
  await expect(results.getByRole("listitem").first()).toContainText("冰箱");
  await expect(results.getByRole("listitem").first()).toContainText(
    "bīng xiāng",
  );
  await expect(results.getByRole("listitem").first()).toContainText("tủ lạnh");
  await expect(results).not.toContainText("lãnh đạo");
  await expect(results.getByRole("button", { name: /Lưu từ/ })).toHaveCount(0);
  await screenshot(page, "lookup-desktop");
  await input.fill("zzzznotaword");
  await button("Xóa bộ lọc").click();
  await expect(input).toHaveValue("");
  await expect(page.locator(".word-row").first()).toBeVisible();
  const response = await page.request.get("/api/v1/words?q=luo2si1dao1");
  expect((await response.json()).data.reference.items[0].simplified).toBe(
    "螺丝刀",
  );
  expect(
    (await page.request.get("/api/v1/words?q=ni&refPage=-2")).status(),
  ).toBe(400);
});
test.describe("Bảng viết cảm ứng", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    colorScheme: "dark",
  });
  test("Viết 口 trên điện thoại và tra phồn thể, phân trang, lọc nguồn", async ({
    page,
  }) => {
    await guest(page);
    await page.goto("/vocabulary");
    await page.getByRole("button", { name: "Viết tay" }).tap();
    const board = page.getByRole("dialog");
    const pad = board.getByRole("img", { name: "Ô viết chữ Hán" });
    for (const line of box) await trace(page, pad, line, true);
    const pick = board.getByRole("button", { name: "口", exact: true });
    await expect(pick).toBeInViewport();
    await screenshot(page, "ink-mobile");
    await page.setViewportSize({ width: 320, height: 660 });
    await screenshot(page, "ink-small");
    await pick.tap();
    await board.getByRole("button", { name: "Tra từ" }).tap();
    await expect(
      page.getByRole("region", { name: "Từ điển mở" }),
    ).toBeVisible();
    await page.goto("/dictionary?q=圖書館");
    const results = page.getByRole("region", { name: "Từ điển mở" });
    const first = results.getByRole("listitem").first();
    await expect(first).toContainText("图书馆");
    await expect(first).toContainText("thư viện");
    await screenshot(page, "lookup-small");
    await page.setViewportSize({ width: 390, height: 844 });
    await screenshot(page, "lookup-mobile");
    await page.getByRole("searchbox", { name: "Tra từ" }).fill("电");
    await expect(
      results.getByRole("link", { name: "Sau", exact: true }),
    ).toBeVisible();
    await results.getByRole("link", { name: "Sau", exact: true }).tap();
    await expect(results.getByText(/Trang 2 \//)).toBeVisible();
    await page.getByLabel("Cấp HSK").selectOption("1");
    await expect(results).not.toBeVisible();
    await page.getByRole("link", { name: "Tra thêm trong CVDICT" }).tap();
    await expect(results).toBeVisible();
    await expect(page.getByLabel("Nguồn", { exact: true })).toHaveValue(
      "cvdict",
    );
    await expect(page.getByLabel("Cấp HSK")).toBeDisabled();
  });
});
