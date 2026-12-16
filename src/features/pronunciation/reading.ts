import { pinyin, polyphonic } from "pinyin-pro";

export type Target = { text: string; pinyin: string };
export type Tone = 0 | 1 | 2 | 3 | 4;
export type Syllable = {
  han: string;
  py: string;
  sound: string;
  tone: Tone;
  rule?: string;
  variable?: boolean;
  pause?: boolean;
};
const marks = ["", "\u0304", "\u0301", "\u030c", "\u0300"];
function base(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0304\u030c]/gu, "")
    .normalize("NFC");
}
function toneOf(py: string) {
  const mark = marks.findIndex(
    (m, i) => i > 0 && py.normalize("NFD").includes(m),
  );
  return Math.max(mark, 0) as Tone;
}

function syllables(text: string) {
  // 儿 in 哪儿 is a suffix. 女儿 has two independent syllables.
  const units = Array.from(
    text.matchAll(/(?:哪|那|这|点|玩)儿|\p{Script=Han}/gu),
  );
  const py = pinyin(text, { type: "array", nonZh: "removed" });
  let i = 0;
  return units.map((m, index) => {
    const han = m[0];
    let value = py[i] ?? "";
    i += Array.from(han).length;
    if (han.endsWith("儿") && han.length === 2) value += "r";
    const next = units[index + 1];
    return {
      han,
      py: value,
      pause:
        !next ||
        /[，。！？、；,.?!;]/u.test(
          text.slice(m.index! + han.length, next.index),
        ),
    };
  });
}
export function transcriptUnits(text: string) {
  return syllables(text).map((x) => ({
    han: x.han,
    py: x.py,
    sound: base(x.py),
  }));
}

export function targetReading(target: Target): Syllable[] {
  const units = syllables(target.text);
  const supplied = target.pinyin
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{Letter}]/gu, "");
  // Use the authored Pinyin (including neutral tones) even for unspaced words.
  const forms = units.map((u) =>
    u.han === "谁" ? "shéi" : u.han === "没" ? "méi" : u.py,
  );
  const plain = base(supplied);
  if (plain && base(forms.join("")) !== plain) {
    // The default reading of an isolated character may differ from the lesson
    // (行 can be háng or xíng). Only use dictionary-supported alternatives.
    let start = 0;
    for (const [i, unit] of units.entries()) {
      if (!plain.startsWith(base(forms[i]), start) && unit.han.length === 1) {
        const choices = polyphonic(unit.han, { type: "array" })[0] ?? [];
        forms[i] =
          choices.find((py) => plain.startsWith(base(py), start)) ?? forms[i];
      }
      start += forms[i].length;
    }
  }
  const match = base(forms.join("")) === plain;
  let offset = 0;
  const rows: Syllable[] = units.map(({ han, py }, i) => {
    const n = forms[i].length;
    const reading = match ? supplied.slice(offset, offset + n) : py;
    offset += n;
    return {
      han,
      py: reading,
      sound: base(reading),
      tone: toneOf(reading),
      pause: units[i].pause,
    };
  });
  const lexical = rows.map((r) => r.tone);
  for (const [i, r] of rows.entries()) {
    const after = units[i].pause ? undefined : lexical[i + 1];
    const before = units[i - 1]?.pause ? undefined : lexical[i - 1];
    if (r.tone === 3 && after === 3) {
      if (before === 3 || (!units[i + 1].pause && lexical[i + 2] === 3)) {
        r.variable = true;
        r.rule = "Chuỗi nhiều thanh 3 có thể đổi theo nhịp ngắt.";
      } else {
        r.tone = 2;
        const spoken = r.py
          .normalize("NFD")
          .replace("\u030c", "\u0301")
          .normalize("NFC");
        r.rule =
          "Hai thanh 3 liền nhau, âm đầu " +
          r.py +
          " đọc lên gần như " +
          spoken +
          ".";
      }
    } else if (r.han === "不" && after === 4 && r.tone !== 0) {
      r.tone = 2;
      r.rule = "不 đứng trước thanh 4 đọc thành bú.";
    } else if (
      r.han === "一" &&
      after &&
      rows[i - 1]?.han !== "第" &&
      r.tone !== 0
    ) {
      r.tone = after === 4 ? 2 : 4;
      r.rule =
        after === 4
          ? "一 trước thanh 4 đọc thành yí."
          : "一 trước thanh 1, 2 hoặc 3 thường đọc thành yì.";
    } else if (r.tone === 3 && after !== undefined) {
      r.rule = "Trong câu, thanh 3 thường chỉ hạ thấp, không cần nhấc lên hết.";
    }
  }
  return rows;
}
