import { describe, it, expect } from "vitest";
import ids from "../../content/mandarin.json";
import { clipId, readCode, safePath } from "../../mobile/src/links";
import lessons from "../../content/lessons.json";
describe("KineHSK Mobile", () => {
  it("maps offline lesson audio to the same Mandarin files", () => {
    for (const l of lessons)
      for (const word of l.words)
        expect(ids).toContain(clipId(" " + word.simplified + " "));
  });
  it("requires a single exact origin and callback shape", () => {
    const code = "c".repeat(64);
    expect(readCode("kinehskmobile://connect?code=" + code)).toBe(code);
    for (const uri of [
      "https://site.local",
      "kinehskmobile://connect?code=1",
      "kinehskmobile://connect?code=" + code + "&x=1",
      "kinehskmobile://connect.example?code=" + code,
    ])
      expect(readCode(uri)).toBeUndefined();
    expect(safePath("/notebook?tab=speech")).toBe(true);
    for (const url of [
      "//bad.invalid",
      "https://bad.invalid",
      "/../auth",
      "/\\evil.test",
      "/with space",
    ])
      expect(safePath(url)).toBe(false);
  });
});
