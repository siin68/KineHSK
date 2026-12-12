import { it, expect } from "vitest";
import { explain } from "@/server/services/tutor";
it("kiểm tra dữ liệu gửi tới trợ giảng, giới hạn phản hồi và từ chối cloud", async () => {
  const phrase = {
    text: "你好吗？",
    pinyin: "Nǐ hǎo ma?",
    translationVi: "Bạn khỏe không?",
    email: "private@example.org",
  };
  const provider =
    (response: string) =>
    async (url: RequestInfo | URL, init?: RequestInit) => {
      expect(url).toBe("http://127.0.0.1:11434/api/generate");
      expect(init?.signal).toBeTruthy();
      expect(init?.body).not.toContain(phrase.email);
      return Response.json({ response, done: true });
    };
  const explanation = "吗 đứng cuối câu hỏi.";
  expect(await explain("local-test", phrase, provider(explanation))).toEqual({
    explanation,
  });
  await expect(
    explain("local-test", phrase, provider("https://example.org")),
  ).rejects.toMatchObject({ status: 503 });
  await expect(
    explain("remote-cloud", phrase, provider(explanation)),
  ).rejects.toMatchObject({ status: 503 });
});
