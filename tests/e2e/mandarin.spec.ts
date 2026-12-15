import { expect, test } from "@playwright/test";
import { mandarinClip } from "../../src/features/lesson/mandarin";
import ids from "../../content/mandarin.json";
import lessons from "../../content/lessons.json";

test("nghe đủ 5 thẻ kể cả 我 trên trình duyệt không có Web Speech", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("/games/pinyin");
  await page.getByRole("button", { name: "Học với tư cách khách" }).click();
  await page.getByRole("button", { name: "Học nhanh 5 từ" }).click();
  const cards = lessons[0].words.slice(0, 5);
  const button = page.getByRole("button", { name: "Nghe phát âm" });
  for (const [i, word] of cards.entries()) {
    await expect(page.locator(".study-card h1")).toHaveText(word.simplified);
    const response = page.waitForResponse(
      (r) => new URL(r.url()).pathname === mandarinClip(word.simplified),
    );
    await button.click();
    expect((await response).ok()).toBe(true);
    await expect(page.getByRole("button", { name: "Dừng nghe" })).toBeVisible();
    if (i === 1)
      await page.screenshot({
        path:
          process.env.KINE_SCREENSHOTS === "1"
            ? "docs/screenshots/game-audio.jpg"
            : "test-results/screens/game-audio.jpg",
        quality: 83,
        animations: "disabled",
      });
    await expect(button).toBeVisible();
    await expect(page.locator(".audio-msg")).toHaveCount(0);
    if (i < 4)
      await page.getByRole("button", { name: "Đã học, từ tiếp theo" }).click();
  }
});

test("Chrome giải mã và kiểm tra tín hiệu thực của toàn bộ MP3", async ({
  page,
}) => {
  await page.goto("/");
  const failures = await page.evaluate(async (keys) => {
    const context = new OfflineAudioContext(1, 24000, 24000);
    const bad: number[] = [];
    const todo = [...keys];
    async function worker() {
      while (todo.length) {
        const id = todo.pop()!;
        try {
          const r = await fetch("/audio/zh-v1/" + id + ".mp3");
          if (!r.ok) throw Error("missing");
          const sound = await context.decodeAudioData(await r.arrayBuffer());
          const samples = sound.getChannelData(0);
          let power = 0;
          for (const x of samples) power += x * x;
          if (
            sound.duration < 0.25 ||
            !(Math.sqrt(power / samples.length) > 0.001)
          )
            bad.push(id);
        } catch {
          bad.push(id);
        }
      }
    }
    await Promise.all(Array.from({ length: 5 }, worker));
    return bad;
  }, ids);
  expect(failures).toEqual([]);
});
