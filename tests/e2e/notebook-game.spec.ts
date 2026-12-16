import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lesson } from "../../src/server/services/catalog";
import { revision } from "../../src/features/pronunciation/progress";
import { db } from "../../src/server/repositories/db";
import { latinKeys, typingKeys } from "../../src/features/pinyin/rules";
import lessons from "../../content/lessons.json";

async function picture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({
    path:
      (process.env.KINE_PICK_IMAGES === "1"
        ? "docs/screenshots/"
        : "test-results/screens/") +
      "pinyin-set-" +
      name +
      ".jpg",
    animations: "disabled",
    quality: 87,
  });
  if (process.env.KINE_AXE === "1") {
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(
        report.violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ]),
      )
      .toEqual([]);
  }
}
test("Sổ tay lưu từng lượt gõ sai và bỏ qua, gợi ý số thanh, chọn rồi gõ đúng để xóa lỗi", async ({
  page,
}) => {
  test.setTimeout(90000);
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const input = page.getByRole("textbox", { name: "Gõ Pinyin" });
  const game = page.locator(".game-question");
  await page.goto("/games/pinyin");
  await btn("Học với tư cách khách").click();
  await btn("Học nhanh 5 từ").click();
  for (let i = 0; i < 4; i++) await btn("Đã học, từ tiếp theo").click();
  await btn("Hoàn tất học nhanh").click();
  await btn("Thêm số thanh").click();
  await btn("Bắt đầu chơi").click();
  const played: string[] = [];
  const prompt = async () => {
    const text = await game.locator("h2").textContent();
    return lessons[0].words.find((w) => w.meaningVi === text)!;
  };
  for (let i = 1; i <= 5; i++) {
    await expect(game).toContainText("Từ " + i + "/5");
    const w = await prompt();
    if (i <= 3) played.push(w.simplified);
    if (i === 2) await btn("Bỏ qua").click();
    else {
      await input.fill(i === 1 ? "zz" : typingKeys(w, i !== 3));
      await btn("Gửi").click();
    }
    if (i === 1) {
      await expect(game).toContainText("Từ 2/5");
      await page.goto("/notebook?tab=typing");
      await expect(btn("Gõ lại 1 từ")).toBeVisible();
      await page.goto("/games/pinyin");
    }
  }
  await expect(btn("Gõ lại 3 từ")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await picture(page, "result");
  await btn("Gõ lại 3 từ").click();
  await expect(btn("Thêm số thanh")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("3 từ Sổ tay")).toBeVisible();
  await page.goto("/notebook?tab=typing");
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(3);
  await picture(page, "mistakes");
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 1280, height: 960 });
  await picture(page, "mistakes-wide");
  for (const [i, filter] of ["Sai chữ", "Bỏ qua", "Sai thanh"].entries()) {
    await btn(filter).click();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("article")).toContainText(played[i]);
  }
  await btn("Chơi Pinyin").click();
  const dialog = page.getByRole("dialog", { name: "Chọn từ chơi Pinyin" });
  await expect(dialog.getByRole("button", { name: /Gõ lại/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dialog
    .getByRole("checkbox", { name: "Chọn " + played[2], exact: true })
    .check();
  await page.setViewportSize({ width: 320, height: 568 });
  await picture(page, "mistakes-pick");
  await btn("Vào trò chơi").click();
  await expect(page.getByText("1 từ Sổ tay")).toBeVisible();
  await expect(btn("Thêm số thanh")).toHaveAttribute("aria-pressed", "true");
  await btn("Bắt đầu chơi").click();
  await expect(game).toContainText("Từ 1/1");
  await input.fill(typingKeys(await prompt(), true));
  await btn("Gửi").click();
  await expect(page.getByText("Đã sửa 1 từ trong ván này.")).toBeVisible();
  await page.getByRole("link", { name: /Sổ tay · Gõ lại/ }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await btn("Gõ lại 2 từ").click();
  await expect(btn("Không dấu")).toHaveAttribute("aria-pressed", "true");
  await btn("Bắt đầu chơi").click();
  for (let i = 1; i <= 2; i++) {
    await expect(game).toContainText("Từ " + i + "/2");
    const w = await prompt();
    expect(played.slice(0, 2)).toContain(w.simplified);
    await input.fill(typingKeys(w, false));
    await btn("Gửi").click();
  }
  await expect(page.getByText("Đã sửa 2 từ trong ván này.")).toBeVisible();
  await page.goto("/notebook?tab=typing");
  await expect(page.getByText(/Không còn từ cần gõ lại/)).toBeVisible();
});
test("Chọn từ yêu thích và lỗi phát âm, chơi đúng bộ, chơi lại, đổi bộ và giữ tiến độ nói", async ({
  page,
}) => {
  test.setTimeout(90000);
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Chỉ dùng DB test");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const pick = (word: string) =>
    page.getByRole("checkbox", { name: "Chọn " + word, exact: true });
  await page.goto("/");
  await btn("Học thử ngay").click();
  await expect(page).toHaveURL(/learn\/chao-hoi/);
  const api = "/api/v1/me/";
  const post = async (path: string, data: unknown) => {
    const res = await page.request.post(api + path, {
      headers: { "x-kine": "1" },
      data,
    });
    expect(res.ok(), path).toBe(true);
  };
  const first = (await lesson("chao-hoi"))!;
  const words = first.senses;
  const word = (han: string) => words.find((w) => w.word.simplified === han)!;
  for (const han of ["你好", "我", "你", "是"])
    await post("saved-words/" + word(han).id, {});
  for (const han of ["我", "叫", "是"]) {
    const w = word(han);
    await post("pronunciation", {
      source: { kind: "word", id: w.id },
      revision: revision({ text: han, pinyin: w.pinyin }),
      requestId: crypto.randomUUID(),
      results: [{ sound: "same", tone: "adjust" }],
    });
  }
  const progress = async () =>
    (await (await page.request.get(api + "pronunciation")).json()).data;
  const prior = await progress();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/notebook");
  await btn("Chơi Pinyin").click();
  const dialog = page.getByRole("dialog", { name: "Chọn từ chơi Pinyin" });
  await expect(dialog).toBeVisible();
  await expect(btn("Vào trò chơi")).toBeDisabled();
  const filter = dialog.getByRole("searchbox");
  await filter.fill("nihao");
  await btn("Chọn tất cả (1)").click();
  await filter.clear();
  await pick("我").check();
  await expect(dialog).toContainText("Đã chọn 2 từ");
  await picture(page, "favorites");
  const tab = dialog.getByRole("button", { name: /Cần sửa/ });
  await tab.click();
  await expect(pick("我")).toBeChecked();
  await pick("叫").check();
  await expect(dialog).toContainText("Đã chọn 3 từ");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(btn("Vào trò chơi")).toBeInViewport({ ratio: 1 });
  await picture(page, "speech");
  await btn("Vào trò chơi").click();
  await expect(page).toHaveURL(/games\/pinyin\?set=/);
  await expect(page.getByText("3 từ Sổ tay")).toBeVisible();
  await page.reload();
  await expect(btn("Không dấu")).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 1280, height: 860 });
  await picture(page, "lobby");
  await btn("30 giây").click();
  await btn("Bắt đầu chơi").click();
  const game = page.locator(".game-question");
  const played: string[] = [];
  for (let i = 1; i <= 3; i++) {
    await expect(game).toContainText("Từ " + i + "/3");
    const meaning = await game.locator("h2").textContent();
    const w = words.find((item) => item.meaningVi === meaning)!;
    played.push(w.word.simplified);
    const input = page.getByRole("textbox", { name: "Gõ Pinyin" });
    await input.fill(latinKeys(w.pinyin));
    await btn("Gửi").click();
    if (i === 1) {
      await expect(game).toContainText("Từ 2/3");
      await page.reload();
    }
  }
  expect(played.sort()).toEqual(["我", "叫", "你好"].sort());
  await expect(page.getByRole("heading", { name: "36 điểm" })).toBeVisible();
  await btn("Chơi lại").click();
  await expect(game).toContainText("Từ 1/3");
  for (let i = 1; i <= 3; i++) {
    await expect(game).toContainText("Từ " + i + "/3");
    await btn("Bỏ qua").click();
  }
  await expect(page.locator(".game-answer")).toHaveCount(3);
  expect(
    (await page.locator(".game-answer b[lang=zh]").allTextContents()).sort(),
  ).toEqual(played);
  await page.getByRole("link", { name: "Chọn lại từ trong Sổ tay" }).click();
  await expect(dialog).toContainText("Đã chọn 3 từ");
  await btn("Bỏ chọn hết").click();
  await tab.click();
  await pick("叫").check();
  await btn("Vào trò chơi").click();
  await expect(page.getByText("1 từ Sổ tay")).toBeVisible();
  await btn("Thêm số thanh").click();
  await btn("Bắt đầu chơi").click();
  await expect(game).toContainText("Từ 1/1");
  await page.getByRole("textbox", { name: "Gõ Pinyin" }).fill("jiao4");
  await btn("Gửi").click();
  await expect(page.getByRole("heading", { name: "10 điểm" })).toBeVisible();
  expect(await progress()).toEqual(prior);
  expect(
    (await (await page.request.get(api + "pinyin")).json()).data.count,
  ).toBe(0);
  expect(errors).toEqual([]);
  await db.$disconnect();
});
