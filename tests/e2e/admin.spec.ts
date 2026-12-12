import { test, expect, type Page } from "@playwright/test";
import { db } from "../../src/server/repositories/db";
import { createAccount } from "../../src/server/auth/accounts";
import { randomUUID } from "node:crypto";

async function account(page: Page, role: "EDITOR" | "ADMIN" | "REVIEWER") {
  const email = randomUUID() + "@test.invalid",
    password = randomUUID();
  await createAccount({ email, password, name: "Biên tập" });
  await db.user.update({ where: { email }, data: { role } });
  await page.goto("/login?next=/admin");
  await page.getByLabel("Email").fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(
    page.getByRole("heading", { name: "Quản trị học liệu" }),
  ).toBeVisible();
}
test.beforeAll(() => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Chỉ chạy trong DB test");
});
test.afterAll(async () => {
  await db.$disconnect();
});
test("Biên tập, duyệt độc lập, xuất bản phiên bản và nhập tệp", async ({
  page,
  browser,
}) => {
  const reviewer = await browser.newPage(),
    admin = await browser.newPage();
  try {
    await account(page, "EDITOR");
    await page.getByLabel("Nội dung gốc").selectOption("f02");
    await expect(
      page.getByRole("textbox", { name: "Nội dung", exact: true }),
    ).toHaveValue(/Ca làm/);
    await page.getByRole("button", { name: "Lưu nháp" }).click();
    await page.getByRole("button", { name: "Gửi duyệt" }).first().click();
    await expect(
      page.getByText("Chờ duyệt", { exact: true }).first(),
    ).toBeVisible();
    await account(reviewer, "REVIEWER");
    await reviewer
      .getByRole("button", { name: "Duyệt", exact: true })
      .first()
      .click();
    await expect(
      reviewer.getByText("Đã duyệt", { exact: true }).first(),
    ).toBeVisible();
    await account(admin, "ADMIN");
    await admin
      .getByRole("button", { name: "Xuất bản", exact: true })
      .first()
      .click();
    await expect(
      admin.getByText("Đã xuất bản", { exact: true }).first(),
    ).toBeVisible();
    await admin.getByText("Nhập học liệu", { exact: true }).click();
    await admin.locator("input[type=file]").setInputFiles({
      name: "check.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "simplified,pinyin,meaningVi,pos,tag\n图书馆,tú shū guǎn,thư viện,Danh từ,daily",
      ),
    });
    await admin.getByLabel("URL nguồn").fill("https://example.org");
    await admin.getByLabel("Phiên bản").fill("01");
    await admin.getByLabel("Ghi công").fill("Kiểm thử");
    await admin.getByLabel("Giấy phép").selectOption("CC0-1.0");
    await admin.getByRole("button", { name: "Kiểm tra tệp" }).click();
    await expect(admin.getByText("Kết quả kiểm tra")).toBeVisible();
  } finally {
    await reviewer.close();
    await admin.close();
  }
});
