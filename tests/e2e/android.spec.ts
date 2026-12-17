import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import release from "../../src/lib/android-release.json";

const apk = "/downloads/KineHSK-Mobile.apk";

test.use({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
});

test("Android mở đúng Phòng học và nhận liên kết xác minh APK", async ({
  page,
  request,
}) => {
  const response = await request.get("/.well-known/assetlinks.json", {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/json");
  const links = await response.json();
  expect(links).toContainEqual({
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: "app.kinehsk.android",
      sha256_cert_fingerprints: [
        expect.stringMatching(/^([A-F0-9]{2}:){31}[A-F0-9]{2}$/),
      ],
    },
  });
  const strings = readFileSync(
    "android/app/src/main/res/values/strings.xml",
    "utf8",
  );
  const entry = strings.match(/<string name="start_url"[^>]*>([^<]+)</)?.[1];
  expect(entry).toBe("https://kine-hsk.vercel.app/dashboard");
  const path = new URL(entry!).pathname;
  await page.goto(path);
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  await expect(
    page.getByRole("button", { name: "Tiếp tục với Google" }),
  ).toBeVisible();
  if (process.env.KINE_ANDROID_IMAGES === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "docs/screenshots/android-login.jpg",
      quality: 88,
      animations: "disabled",
    });
  }
  await page.getByRole("button", { name: "Học với tư cách khách" }).tap();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: /Chào/ })).toBeVisible();
  await page.goto("/settings");
  await expect(
    page.getByRole("link", { name: /Tải app Android/ }),
  ).toHaveAttribute("href", apk);
});

test("Tải đúng APK đã ký từ trang công khai mà không cần đăng nhập", async ({
  page,
  request,
}) => {
  const headers = await request.head(apk, { maxRedirects: 0 });
  expect(headers.status()).toBe(200);
  expect(headers.headers()["content-type"]).toContain(
    "application/vnd.android.package-archive",
  );
  expect(headers.headers()["content-disposition"]).toContain("attachment");
  expect(Number(headers.headers()["content-length"])).toBe(release.bytes);
  await page.goto("/login");
  const button = page.getByRole("link", { name: /Tải app Android/ });
  await expect(button).toHaveAttribute("href", apk);
  await page.goto("/");
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute("href", apk);
  if (process.env.KINE_DOWNLOAD_IMAGES === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "docs/screenshots/download-home.jpg",
      quality: 88,
      animations: "disabled",
    });
  }
  await page.getByRole("link", { name: "Cách cài" }).tap();
  await expect(page).toHaveURL(/\/android$/);
  const direct = page.getByRole("link", { name: "Tải APK cho Android" });
  await expect(direct).toHaveAttribute("href", apk);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    direct.tap(),
  ]);
  expect(download.suggestedFilename()).toBe("KineHSK-Mobile.apk");
  const hash = createHash("sha256")
    .update(readFileSync(await download.path()))
    .digest("hex")
    .toUpperCase();
  expect(hash).toBe(release.sha256);
  await page.locator("summary").tap();
  await expect(page.locator("code")).toHaveText(hash);
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.locator("summary").click();
  await page.emulateMedia({ colorScheme: "dark" });
  const preview = page.getByRole("img", { name: /Bảng viết chữ Hán/ });
  await expect
    .poll(() =>
      preview.evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  if (process.env.KINE_DOWNLOAD_IMAGES === "1") {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
    });
    await page.screenshot({
      path: "docs/screenshots/download-android.jpg",
      quality: 88,
      animations: "disabled",
      fullPage: true,
    });
  }
});
