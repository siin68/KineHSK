import { test, expect, type Page } from "@playwright/test";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { db } from "../../src/server/repositories/db";
import { createAccount } from "../../src/server/auth/accounts";

const callback = "http://localhost:3100/api/auth/callback/google";
async function google(
  page: Page,
  sub: string,
  mode: "verified" | "unverified" | "cancel" | "bad-state" = "verified",
) {
  await page.route(
    "https://accounts.google.com/**",
    async (route) => {
      const url = new URL(route.request().url());
      const q = url.searchParams;
      expect(url.pathname).toBe("/o/oauth2/v2/auth");
      expect(q.get("client_id")).toBe("kine-e2e.invalid");
      expect(q.has("client_secret")).toBe(false);
      expect(q.get("redirect_uri")).toBe(callback);
      expect(q.get("code_challenge_method")).toBe("S256");
      expect(q.get("state")).toBeTruthy();
      expect(q.get("nonce")).toBeTruthy();
      const result = new URL(callback);
      result.searchParams.set(
        "state",
        mode === "bad-state" ? "wrong" : q.get("state")!,
      );
      if (mode === "cancel") result.searchParams.set("error", "access_denied");
      else
        result.searchParams.set(
          "code",
          Buffer.from(
            JSON.stringify({
              sub,
              nonce: q.get("nonce"),
              challenge: q.get("code_challenge"),
              verified: mode === "verified",
            }),
          ).toString("base64url"),
        );
      await route.fulfill({ status: 302, headers: { location: result.href } });
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Tiếp tục với Google" }).click();
}

test.beforeEach(() => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Chỉ chạy trong DB test");
});

test("Google trên web cấp một phiên riêng cho mobile và đồng bộ hai chiều", async ({
  page,
  request,
}) => {
  const verifier = randomBytes(32).toString("hex");
  const challenge = createHash("sha256").update(verifier).digest("hex");
  await page.goto("/mobile/connect?challenge=" + challenge);
  await google(page, randomUUID());
  await page
    .getByRole("button", { name: "Cho phép đăng nhập trên điện thoại" })
    .click();
  const link = page.getByRole("link", { name: "Trở về KineHSK Mobile" });
  await expect(link).toHaveAttribute(
    "href",
    /^kinehskmobile:\/\/connect\?code=[a-f0-9]{64}$/,
  );
  const mobileCode = new URL(
    (await link.getAttribute("href"))!,
  ).searchParams.get("code")!;
  const { csrfToken } = await (await request.get("/api/auth/csrf")).json();
  const response = await request.post("/api/auth/callback/credentials", {
    headers: { "X-Auth-Return-Redirect": "1" },
    form: {
      csrfToken,
      mobileCode,
      verifier,
      callbackUrl: "http://localhost:3100/dashboard",
    },
  });
  expect((await response.json()).url).toBe("http://localhost:3100/dashboard");
  const web = page.context().request;
  const user = async (client: typeof request) =>
    (await (await client.get("/api/auth/session")).json()).user.id;
  expect(await user(request)).toBe(await user(web));
  const headers = { "x-kine": "1" };
  const { data: lesson } = await (
    await request.get("/api/v1/lessons/chao-hoi")
  ).json();
  const id = lesson.senses[0].id;
  expect(
    (
      await request.post("/api/v1/me/saved-words/" + id, { headers, data: {} })
    ).ok(),
  ).toBeTruthy();
  expect(
    (await (await web.get("/api/v1/me/saved-words")).json()).data,
  ).toContain(id);
  const { data: attempt } = await (
    await web.post("/api/v1/attempts", {
      headers,
      data: { lessonId: lesson.lessonId },
    })
  ).json();
  expect(
    (
      await request.put("/api/v1/attempts/" + attempt.id + "/progress", {
        headers,
        data: { cursor: 2 },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (await (await web.get("/api/v1/attempts/" + attempt.id)).json()).data
      .cursor,
  ).toBe(2);
  expect(
    (await (await request.get("/api/v1/me/dashboard")).json()).data.open.id,
  ).toBe(attempt.id);
});

test.describe("Biểu mẫu chưa có JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("không cho nhập và gửi mật khẩu bằng GET", async ({ page }) => {
    for (const action of ["login", "register", "recovery"]) {
      await page.goto("/" + action);
      await expect(page.locator("form")).toHaveAttribute("method", "post");
      await expect(page.locator('input[type="password"]')).toBeDisabled();
      await expect(page.getByLabel("Email", { exact: true })).toBeDisabled();
      await expect(page.locator("form .btn")).toBeDisabled();
      // The streamed form stays hidden until JavaScript reveals the page.
      if (action === "login")
        await expect(
          page.locator("button").filter({ hasText: "Học với tư cách khách" }),
        ).toBeDisabled();
    }
  });
});

test("Google tạo đúng một hồ sơ và đăng nhập lại theo sub", async ({
  page,
}) => {
  const sub = randomUUID(),
    email = sub + "@test.invalid";
  await page.goto("/login?next=/dictionary");
  await google(page, sub);
  await expect(page).toHaveURL("/dictionary");
  const user = await db.user.findUniqueOrThrow({
    where: { email },
    include: { settings: true, accounts: true },
  });
  expect(user.settings).toBeTruthy();
  expect(user.emailVerified).toBeTruthy();
  expect(user.accounts).toMatchObject([
    {
      provider: "google",
      providerAccountId: sub,
      access_token: null,
      id_token: null,
    },
  ]);
  await page.waitForFunction(
    (id) => localStorage.getItem("kine-user") === id,
    user.id,
  );
  await page.keyboard.press("Control+k");
  await expect(page.getByLabel("Tra từ nhanh")).toBeFocused();
  await page.context().clearCookies();
  await page.goto("/login?next=//example.org");
  await google(page, sub);
  await expect(page).toHaveURL("/dashboard");
  expect(await db.session.count({ where: { userId: user.id } })).toBe(2);
});

test("Google giữ tiến độ khách và thu hồi phiên khách cũ", async ({ page }) => {
  const sub = randomUUID();
  await page.goto("/");
  const card = page.getByRole("region", { name: "Thẻ từ vựng học thử" });
  await expect(card).toContainText("你好");
  await page.getByLabel("Từ tiếp theo").click();
  await expect(card).toContainText("我");
  await page.getByRole("button", { name: /Nhà máy/ }).click();
  await expect(page).toHaveURL(/learn\?track=factory/);
  const me = await (await page.request.get("/api/auth/session")).json();
  const id = me.user.id;
  await db.userSettings.update({
    where: { userId: id },
    data: { dailyGoalMinutes: 45 },
  });
  const old = await db.session.findFirstOrThrow({ where: { userId: id } });
  await page.goto("/register");
  await google(page, sub);
  await expect(page).toHaveURL(/\/onboarding$/);
  const u = await db.user.findUniqueOrThrow({
    where: { id },
    include: { settings: true },
  });
  expect(u).toMatchObject({
    email: sub + "@test.invalid",
    guest: false,
    settings: { dailyGoalMinutes: 45 },
  });
  expect(await db.session.findUnique({ where: { id: old.id } })).toBeNull();
});
test("Chủ tài khoản mật khẩu liên kết Google từ Cài đặt", async ({ page }) => {
  const sub = randomUUID(),
    email = sub + "@test.invalid",
    password = randomUUID();
  await createAccount({ name: "An", email, password });
  await page.goto("/login");
  await google(page, sub);
  await expect(page.getByText(/Email này đã có tài khoản/)).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/settings");
  await google(page, sub);
  await expect(
    page.getByText("Đã liên kết với tài khoản của bạn."),
  ).toBeVisible();
  await page.context().clearCookies();
  await page.goto("/login");
  await google(page, sub);
  await expect(page.getByRole("heading", { name: "Chào An!" })).toBeVisible();
});

test("Từ chối hủy cấp quyền, state sai và email chưa xác minh", async ({
  page,
}) => {
  const sub = randomUUID();
  for (const mode of ["cancel", "bad-state", "unverified"] as const) {
    await page.goto("/login");
    await google(page, sub, mode);
    await expect(page).toHaveURL(/login\?error=/);
    await expect(
      page.getByRole("alert").filter({ hasText: /Google/ }),
    ).toBeVisible();
    expect((await page.request.get("/api/v1/me/dashboard")).status()).toBe(401);
  }
  expect(
    await db.user.findUnique({ where: { email: sub + "@test.invalid" } }),
  ).toBeNull();
});
