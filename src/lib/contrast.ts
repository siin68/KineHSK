export type ContrastWord = {
  id?: string;
  simplified: string;
  pinyin: string;
  meaningVi: string;
};

export type ContrastCategory = "tone" | "aspiration" | "sibilant" | "vowel";

export type ContrastPair = {
  id: string;
  category: ContrastCategory;
  a: ContrastWord;
  b: ContrastWord;
  focus: string;
  tip: string;
};

export type ContrastQuestion = {
  id: string;
  pair: ContrastPair;
  targetSide: "a" | "b";
  flipped: boolean;
  retry?: boolean;
};

export const CONTRAST_CATEGORIES: {
  id: ContrastCategory | "all";
  label: string;
  short: string;
}[] = [
  { id: "all", label: "Tất cả", short: "Tổng hợp" },
  { id: "tone", label: "Thanh điệu", short: "Thanh điệu" },
  { id: "aspiration", label: "Bật hơi", short: "Bật hơi" },
  { id: "sibilant", label: "Uốn lưỡi", short: "Uốn lưỡi" },
  { id: "vowel", label: "Vần gần âm", short: "Vần gần" },
];

type Syllable = {
  base: string;
  init: string;
  fin: string;
  tone: number;
};

const TONE_MARKS: Record<string, [string, number]> = {
  ā: ["a", 1],
  á: ["a", 2],
  ǎ: ["a", 3],
  à: ["a", 4],
  ē: ["e", 1],
  é: ["e", 2],
  ě: ["e", 3],
  è: ["e", 4],
  ī: ["i", 1],
  í: ["i", 2],
  ǐ: ["i", 3],
  ì: ["i", 4],
  ō: ["o", 1],
  ó: ["o", 2],
  ǒ: ["o", 3],
  ò: ["o", 4],
  ū: ["u", 1],
  ú: ["u", 2],
  ǔ: ["u", 3],
  ù: ["u", 4],
  ǖ: ["v", 1],
  ǘ: ["v", 2],
  ǚ: ["v", 3],
  ǜ: ["v", 4],
  ü: ["v", 0],
};

const TONE_LABEL: Record<number, string> = {
  1: "Thanh 1",
  2: "Thanh 2",
  3: "Thanh 3",
  4: "Thanh 4",
  5: "Thanh nhẹ",
};

const TONE_HINT: Record<number, string> = {
  1: "giữ ngang và cao đều",
  2: "đi lên dứt khoát từ giữa lên cao",
  3: "hạ xuống thấp nhất rồi mới nhích nhẹ",
  4: "rơi nhanh và mạnh từ cao xuống thấp",
  5: "đọc thật ngắn, nhẹ và không nhấn mạnh",
};

const ASPIRATION_PAIRS = new Map<string, [string, string]>([
  ["b:p", ["b", "p"]],
  ["p:b", ["b", "p"]],
  ["d:t", ["d", "t"]],
  ["t:d", ["d", "t"]],
  ["g:k", ["g", "k"]],
  ["k:g", ["g", "k"]],
  ["z:c", ["z", "c"]],
  ["c:z", ["z", "c"]],
  ["zh:ch", ["zh", "ch"]],
  ["ch:zh", ["zh", "ch"]],
  ["j:q", ["j", "q"]],
  ["q:j", ["j", "q"]],
]);

const SIBILANT_SET = new Set([
  "z:zh",
  "zh:z",
  "c:ch",
  "ch:c",
  "s:sh",
  "sh:s",
  "r:l",
  "l:r",
  "x:s",
  "s:x",
  "x:sh",
  "sh:x",
  "q:ch",
  "ch:q",
  "j:zh",
  "zh:j",
  "ch:sh",
  "sh:ch",
  "zh:sh",
  "sh:zh",
  "zh:r",
  "r:zh",
  "ch:r",
  "r:ch",
  "sh:r",
  "r:sh",
]);

const VOWEL_SET = new Set([
  "an:ang",
  "ang:an",
  "en:eng",
  "eng:en",
  "in:ing",
  "ing:in",
  "ian:iang",
  "iang:ian",
  "uan:uang",
  "uang:uan",
  "uo:ou",
  "ou:uo",
  "ui:uo",
  "uo:ui",
  "ui:u",
  "u:ui",
  "u:uo",
  "uo:u",
  "u:ue",
  "ue:u",
  "a:ai",
  "ai:a",
  "e:ei",
  "ei:e",
  "i:ie",
  "ie:i",
  "o:ou",
  "ou:o",
]);

function parsePinyin(pinyin: string): Syllable[] {
  return pinyin
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => {
      let base = "";
      let tone = 5;
      for (const ch of part.toLowerCase()) {
        const hit = TONE_MARKS[ch];
        if (hit) {
          base += hit[0];
          if (hit[1]) tone = hit[1];
        } else if (/[a-z]/.test(ch)) {
          base += ch;
        }
      }
      const match = /^(zh|ch|sh|[bpmfdtnlgkhjqxzcsryw])?(.*)$/.exec(base);
      return {
        base,
        init: match?.[1] || "",
        fin: match?.[2] || "",
        tone,
      };
    });
}

function describeInitial(init: string) {
  if (["zh", "ch", "sh", "r"].includes(init)) {
    return `"${init}" cong đầu lưỡi về phía vòm cứng`;
  }
  if (["j", "q", "x"].includes(init)) {
    return `"${init}" áp mặt lưỡi sát lợi dưới, môi hơi kéo ngang`;
  }
  if (["z", "c", "s"].includes(init)) {
    return `"${init}" đặt đầu lưỡi phẳng ngay sau răng cửa`;
  }
  return `"${init}" đặt đầu lưỡi chạm nhẹ chân răng trên`;
}

function describeVowelPair(f1: string, f2: string) {
  const pair = [f1, f2].sort().join(":");
  if (pair.includes("ng")) {
    return `Chú ý âm mũi cuối: "${f1}" và "${f2}" khác nhau ở vị trí chặn luồng hơi mũi (-n đầu lưỡi, -ng cuống lưỡi).`;
  }
  if (pair === "ou:uo") {
    return `"-uo" mở từ môi tròn sang "ô/ơ", còn "-ou" trượt khép môi dần về âm "u".`;
  }
  if (pair === "u:ue") {
    return `"${f1}" giữ nguyên một vị trí môi tròn, còn "${f2}" trượt miệng sang âm "ê".`;
  }
  if (pair === "a:ai" || pair === "e:ei" || pair === "i:ie") {
    return `Một âm là nguyên âm đơn giữ nguyên khẩu hình, âm kia là nguyên âm kép có bước trượt rõ ở cuối.`;
  }
  return `Nghe kỹ độ tròn môi và âm kết thúc giữa vần "-${f1}" và "-${f2}".`;
}

export function buildContrastPairs(words: ContrastWord[]): ContrastPair[] {
  const unique: { word: ContrastWord; syls: Syllable[] }[] = [];
  const seen = new Set<string>();
  for (const w of words) {
    const simplified = w.simplified.trim();
    const pinyin = w.pinyin.trim();
    if (!simplified || !pinyin) continue;
    const key = simplified + "|" + pinyin;
    if (seen.has(key)) continue;
    seen.add(key);
    const syls = parsePinyin(pinyin);
    if (syls.length >= 1 && syls.length <= 2) {
      unique.push({ word: w, syls });
    }
  }

  const pairs: ContrastPair[] = [];
  const added = new Set<string>();

  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      const A = unique[i];
      const B = unique[j];
      if (A.syls.length !== B.syls.length) continue;

      // Never pair exact homophones (same base and same tones across all syllables).
      const exactSame = A.syls.every(
        (s, idx) => s.base === B.syls[idx].base && s.tone === B.syls[idx].tone,
      );
      if (exactSame) continue;

      const pairKey = [
        A.word.simplified + ":" + A.word.pinyin,
        B.word.simplified + ":" + B.word.pinyin,
      ]
        .sort()
        .join("||");
      if (added.has(pairKey)) continue;

      // 1. Pure tone contrast: identical segmental base on every syllable.
      if (A.syls.every((s, idx) => s.base === B.syls[idx].base)) {
        const diffAt = A.syls.findIndex(
          (s, idx) => s.tone !== B.syls[idx].tone,
        );
        const t1 = A.syls[diffAt].tone;
        const t2 = B.syls[diffAt].tone;
        added.add(pairKey);
        pairs.push({
          id: "tone-" + pairs.length,
          category: "tone",
          a: A.word,
          b: B.word,
          focus: `${TONE_LABEL[t1]} ↔ ${TONE_LABEL[t2]}`,
          tip: `${TONE_LABEL[t1]} ${TONE_HINT[t1]}; còn ${TONE_LABEL[t2]} ${TONE_HINT[t2]}.`,
        });
        continue;
      }

      // 2. Segmental contrast on exactly one syllable (other syllable shares identical base).
      const diffBaseIdx = A.syls
        .map((s, idx) => (s.base === B.syls[idx].base ? -1 : idx))
        .filter((idx) => idx >= 0);
      if (diffBaseIdx.length !== 1) continue;

      const x = A.syls[diffBaseIdx[0]];
      const y = B.syls[diffBaseIdx[0]];
      const initKey = x.init + ":" + y.init;
      const finKey = x.fin + ":" + y.fin;

      const asp = x.fin === y.fin ? ASPIRATION_PAIRS.get(initKey) : undefined;
      if (asp) {
        added.add(pairKey);
        pairs.push({
          id: "asp-" + pairs.length,
          category: "aspiration",
          a: A.word,
          b: B.word,
          focus: `${asp[0]} ↔ ${asp[1]}`,
          tip: `Âm "${asp[1]}" bật luồng hơi mạnh (đặt tay trước miệng thấy gió), còn âm "${asp[0]}" không bật hơi.`,
        });
        continue;
      }

      if (x.fin === y.fin && SIBILANT_SET.has(initKey)) {
        added.add(pairKey);
        pairs.push({
          id: "sib-" + pairs.length,
          category: "sibilant",
          a: A.word,
          b: B.word,
          focus: `${x.init} ↔ ${y.init}`,
          tip: `${describeInitial(x.init)}; còn ${describeInitial(y.init)}.`,
        });
        continue;
      }

      if (x.init === y.init && VOWEL_SET.has(finKey)) {
        added.add(pairKey);
        pairs.push({
          id: "vow-" + pairs.length,
          category: "vowel",
          a: A.word,
          b: B.word,
          focus: `-${x.fin} ↔ -${y.fin}`,
          tip: describeVowelPair(x.fin, y.fin),
        });
      }
    }
  }

  return pairs;
}

function shuffleWith<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pickContrastRound(
  pairs: ContrastPair[],
  category: ContrastCategory | "all",
  size = 10,
  rng: () => number = Math.random,
): ContrastQuestion[] {
  let chosen: ContrastPair[] = [];
  if (category === "all") {
    // Interleave across all 4 categories for balanced ear training.
    const buckets: Record<ContrastCategory, ContrastPair[]> = {
      tone: shuffleWith(
        pairs.filter((p) => p.category === "tone"),
        rng,
      ),
      aspiration: shuffleWith(
        pairs.filter((p) => p.category === "aspiration"),
        rng,
      ),
      sibilant: shuffleWith(
        pairs.filter((p) => p.category === "sibilant"),
        rng,
      ),
      vowel: shuffleWith(
        pairs.filter((p) => p.category === "vowel"),
        rng,
      ),
    };
    const order: ContrastCategory[] = [
      "tone",
      "aspiration",
      "sibilant",
      "vowel",
    ];
    let guard = 0;
    while (chosen.length < size && guard < 200) {
      let progressed = false;
      for (const cat of order) {
        const next = buckets[cat].shift();
        if (next && chosen.length < size) {
          chosen.push(next);
          progressed = true;
        }
      }
      if (!progressed) break;
      guard++;
    }
    chosen = shuffleWith(chosen, rng);
  } else {
    chosen = shuffleWith(
      pairs.filter((p) => p.category === category),
      rng,
    ).slice(0, size);
  }

  return chosen.map((pair, idx) => ({
    id: `${pair.id}-${idx}`,
    pair,
    targetSide: rng() < 0.5 ? "a" : "b",
    flipped: rng() < 0.5,
  }));
}
