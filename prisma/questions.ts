import { randomUUID } from "node:crypto";
import type lessons from "../content/lessons.json";
import {
  prompt,
  keySchema,
  type Key,
  type Prompt,
} from "../src/features/lesson/model";
type Lesson = (typeof lessons)[number];
export function questions(l: Lesson, ids: string[]) {
  const out: {
    position: number;
    type: string;
    promptJson: Prompt;
    answerJson: Key;
    explanation: string;
  }[] = [];
  function add(q: Prompt, k: Key, explanation: string) {
    out.push({
      position: out.length,
      type: q.type,
      promptJson: prompt.parse(q),
      answerJson: keySchema.parse(k),
      explanation,
    });
  }
  const words = l.words;
  const option = (label: string) => ({ id: randomUUID(), label });
  const show = (w: Lesson["words"][number]) =>
    w.simplified + " · " + w.pinyin + " · " + w.meaningVi;
  for (const [i, type] of (
    [
      "meaning",
      "hanzi",
      "pinyin",
      "audio",
      "meaning",
      "hanzi",
      "pinyin",
      "audio",
    ] as const
  ).entries()) {
    const w = words[i],
      field =
        type === "hanzi"
          ? "simplified"
          : type === "pinyin"
            ? "pinyin"
            : "meaningVi";
    const pool = words
      .filter((x, j) => j !== i && x[field] !== w[field])
      .sort((a, b) => Number(b.pos === w.pos) - Number(a.pos === w.pos));
    const options = Array.from(
      new Set([w[field], ...pool.map((p) => p[field])]),
    )
      .slice(0, 4)
      .map(option);
    const base = {
      cue:
        type === "audio" ? "" : type === "hanzi" ? w.meaningVi : w.simplified,
      question:
        type === "audio"
          ? "Nghe và chọn nghĩa đúng"
          : type === "hanzi"
            ? "Chọn từ tiếng Trung"
            : type === "pinyin"
              ? "Chọn cách đọc đúng"
              : "Chọn nghĩa phù hợp",
      options,
      senseId: ids[i],
    };
    const sample = l.examples.find((e) => e.text.includes(w.simplified));
    add(
      type === "audio"
        ? { ...base, type, audio: w.simplified }
        : { ...base, type },
      {
        solutions: [options[0].id],
        display: w[field],
        example: sample
          ? sample.text + " · " + sample.translationVi
          : undefined,
      },
      show(w),
    );
  }
  const tail = words[8];
  add(
    {
      type: "typing",
      cue: tail.meaningVi,
      question: "Gõ từ đã học bằng chữ Hán",
      senseId: ids[8],
    },
    { solutions: [tail.simplified], display: tail.simplified },
    show(tail),
  );
  const order = l.tokens.map(option);
  add(
    {
      type: "order",
      cue: l.examples[4].translationVi,
      question: "Sắp xếp thành câu",
      options: order,
    },
    {
      solutions: [order.map((o) => o.id)],
      display: l.examples[4].text,
      example: l.examples[4].pinyin,
    },
    l.grammar,
  );
  const last = words.slice(-3),
    match = last.map((x) => option(x.meaningVi));
  add(
    {
      type: "match",
      cue: "",
      question: "Ghép từng từ với nghĩa",
      left: last.map((w) => option(w.simplified)),
      options: match,
    },
    {
      solutions: [match.map((m) => m.id)],
      display: last.map(show).join(" · "),
    },
    "Đọc lại từng cặp và so sánh cách dùng.",
  );
  const lines = l.examples.slice(0, 4),
    opts = lines.map((x) => option(x.translationVi));
  const gap = l.tokens[1],
    fill = Array.from(new Set([gap, ...l.tokens])).map(option);
  if (l.track === "pinyin") {
    const tones = words.slice(0, 5).map((w) => option(w.pinyin));
    add(
      {
        type: "tone",
        question: "Chọn âm mang thanh ba",
        cue: "马",
        options: tones,
      },
      { solutions: [tones[2].id], display: "mǎ" },
      l.grammar,
    );
  } else if (
    l.slug === "chao-hoi" ||
    l.slug.startsWith("f0") ||
    l.slug === "gia-dinh"
  ) {
    add(
      {
        type: "reading",
        question: "Câu thứ hai có nghĩa là gì?",
        cue: lines[0].text + " " + lines[1].text,
        options: opts,
      },
      { solutions: [opts[1].id], display: opts[1].label },
      lines[1].pinyin,
    );
  } else
    add(
      {
        type: "blank",
        question: "Điền phần còn thiếu theo nghĩa tiếng Việt",
        cue:
          l.tokens.map((s, i) => (i === 1 ? "＿" : s)).join("") +
          " · " +
          l.examples[4].translationVi,
        options: fill,
      },
      { solutions: [fill[0].id], display: l.examples[4].text },
      l.grammar,
    );
  return out;
}
