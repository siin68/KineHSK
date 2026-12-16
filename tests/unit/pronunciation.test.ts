import { expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import usage from "../../content/usage.json";
import {
  align,
  compare,
  timedUnits,
  type Token,
} from "@/features/pronunciation/compare";
import { targetReading } from "@/features/pronunciation/reading";
import { assessTone, pitchTrack } from "@/features/pronunciation/tone";
import {
  assessWord,
  groupWords,
  outcomes,
} from "@/features/pronunciation/progress";

const samples = new Float32Array(16000);
const syllables = (text: string, pinyin = "") =>
  targetReading({ text, pinyin });
const tokens = (word: string, conf = 1): Token[] => [
  { word, start: 0, end: 1, conf },
];
const heard = (word: string, conf = 1) =>
  timedUnits(tokens(word, conf), samples);
it("tách đủ 270 từ và 195 câu theo Pinyin của bài, kể cả thanh nhẹ và âm cuốn lưỡi", () => {
  const phrases = [
    ...lessons.flatMap((l) => [
      ...l.examples,
      ...l.words.map((w) => ({ text: w.simplified, pinyin: w.pinyin })),
    ]),
    ...usage,
  ];
  expect(phrases).toHaveLength(465);
  for (const phrase of phrases) {
    const rows = targetReading(phrase);
    expect(rows.map((w) => w.py).join(""), phrase.text).toBe(
      phrase.pinyin
        .normalize("NFC")
        .toLowerCase()
        .replace(/[^\p{Letter}]/gu, ""),
    );
    expect(rows.map((w) => w.han).join("")).toBe(
      phrase.text.replace(/[^\p{Script=Han}]/gu, ""),
    );
  }
  expect(syllables("名字", "míngzi").map((x) => x.tone)).toEqual([2, 0]);
  expect(syllables("这儿", "zhèr")).toHaveLength(1);
  expect(syllables("女儿", "nǚ ér")).toHaveLength(2);
});
it("nhận biến điệu và không ép đổi thanh khi ngắt câu", () => {
  expect(syllables("你好，给我。").map((x) => x.tone)).toEqual([2, 3, 2, 3]);
  expect(
    syllables("不怕，一个，一天", "bù pà yī gè yī tiān").map((x) => x.tone),
  ).toEqual([2, 4, 2, 4, 4, 1]);
  expect(syllables("第一课", "dì yī kè")[1].tone).toBe(1);
  expect(syllables("我也好")[0].variable).toBe(true);
});
it("căn từ thay thế, thiếu và thừa nhưng không kết luận từ sai chỉ vì chữ đồng âm", () => {
  expect(
    align(syllables("你家有几口人"), heard("我家有四口人")).map((r) => r.sound),
  ).toEqual(["different", "same", "same", "different", "same", "same"]);
  expect(align(syllables("我叫小明"), heard("我小明"))[1].sound).toBe(
    "missing",
  );
  expect(align(syllables("我叫小明"), heard("我也叫小明"))[1].sound).toBe(
    "extra",
  );
  expect(align(syllables("他是老师"), heard("她是老师"))[0].sound).toBe("same");
  expect(align(syllables("你"), heard("我", 0.3))[0].sound).toBe("unsure");
});
it("từ nhiều âm tiết giữ thứ tự và ranh giới thời gian trong khoảng đã nhận diện", () => {
  const rows = heard("很高兴");
  expect(rows[0].start).toBe(0);
  expect(rows.at(-1)?.end).toBe(1);
  expect(rows[0].end).toBe(rows[1].start);
  for (const r of rows) expect(r.end - r.start).toBeGreaterThan(0.2);
});
it("nhóm theo từ dài nhất có cách đọc phù hợp, tôn trọng dấu câu và giữ âm chưa có mục từ", () => {
  const words = [
    ["你", "nǐ"],
    ["你好", "nǐ hǎo"],
    ["行", "háng"],
  ].map(([hanzi, pinyin]) => ({
    hanzi,
    pinyin,
    id: hanzi,
    reading: syllables(hanzi, pinyin),
  }));
  const parts = groupWords(
    syllables("你好，你，好！行。", "nǐ hǎo nǐ hǎo xíng"),
    words,
  );
  expect(parts.map((g) => [g.hanzi, g.senseId, g.offset, g.length])).toEqual([
    ["你好", "你好", 0, 2],
    ["你", "你", 2, 1],
    ["好", null, 3, 1],
    ["行", null, 4, 1],
  ]);
});
it("chỉ gửi loại kết quả của âm đích, loại âm thừa, chữ nhận diện và mốc thời gian", () => {
  const result = outcomes({
    findings: align(syllables("我叫小明"), heard("我也叫小明")),
  });
  expect(result).toHaveLength(4);
  for (const row of result) {
    expect(Object.keys(row).sort()).toEqual(["sound", "tone"]);
    expect(row.sound).toBe("same");
  }
});
it("chỉ tăng chuỗi khi khớp toàn bộ phần âm và các vị trí thanh đã nhắc sửa", () => {
  const match = { sound: "same", tone: "match" } as const;
  const neutral = { sound: "same", tone: "neutral" } as const;
  expect(assessWord([match, neutral], [0]).correct).toBe(true);
  expect(assessWord([match, neutral], [1]).correct).toBe(false);
  expect(assessWord([{ sound: "unsure", tone: "unclear" }], [])).toMatchObject({
    miss: false,
    correct: false,
  });
  expect(
    assessWord(
      [
        { sound: "missing", tone: "unclear" },
        { sound: "same", tone: "adjust" },
      ],
      [],
    ),
  ).toEqual({
    sound: true,
    tones: [1],
    miss: true,
    correct: false,
  });
});

function voice(curve: (t: number) => number, base = 200) {
  let phase = 0;
  return Float32Array.from({ length: 16000 }, (_, i) => {
    phase += (Math.PI * 2 * base * 2 ** (curve(i / 16000) / 12)) / 16000;
    return 0.32 * Math.sin(phase);
  });
}
it("đo tín hiệu đổi cao độ trên hai quãng giọng, không lấy thanh từ chữ nhận diện", () => {
  for (const base of [135, 240]) {
    const flat = voice(() => 0, base);
    const falling = voice((t) => 4 - 9 * t, base);
    const rising = voice((t) => -3 + 7 * t, base);
    const dip = voice((t) => 10 * Math.abs(t - 0.5), base);
    for (const [i, signal] of [flat, rising, dip, falling].entries()) {
      const tone = ([1, 2, 3, 4] as const)[i];
      expect(assessTone({ tone }, pitchTrack(signal), true).status).toBe(
        "match",
      );
    }
    const target = { text: "妈", pinyin: "mā" };
    expect(compare(target, tokens("骂"), flat).findings[0].tone.status).toBe(
      "match",
    );
    expect(compare(target, tokens("妈"), falling).findings[0].tone.status).toBe(
      "adjust",
    );
    expect(assessTone({ tone: 4 }, pitchTrack(rising)).status).toBe("adjust");
  }
});
it("loại phần đuôi âm trước khi phụ âm vô thanh ngăn cách hai phần", () => {
  const track = [
    -4,
    -4,
    -3,
    -3,
    ...Array(8).fill(null),
    4,
    4,
    3,
    3,
    3,
    2,
    1,
    1,
    0,
    0,
    -1,
    -2,
  ];
  expect(assessTone({ tone: 4 }, track).status).toBe("match");
  expect(assessTone({ tone: 1 }, track).status).toBe("adjust");
});
it("bỏ qua đoạn thiếu tín hiệu, ngắt quãng, thanh nhẹ và chuỗi nhiều thanh 3", () => {
  const voiceFrames = Array(20).fill(2);
  expect(assessTone({ tone: 0 }, voiceFrames).status).toBe("neutral");
  expect(assessTone({ tone: 3, variable: true }, voiceFrames).status).toBe(
    "unclear",
  );
  expect(assessTone({ tone: 2 }, [1, 2, 3]).status).toBe("unclear");
  expect(
    assessTone({ tone: 4 }, [
      ...voiceFrames,
      ...Array(18).fill(null),
      ...voiceFrames,
    ]).status,
  ).toBe("unclear");
  expect(() =>
    compare({ text: "我", pinyin: "wǒ" }, tokens("我"), samples),
  ).toThrow(/Chưa đo/);
  expect(() => compare({ text: "我", pinyin: "wǒ" }, [], samples)).toThrow(
    /Chưa nghe/,
  );
});
