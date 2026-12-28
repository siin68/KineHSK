export type AlignEntry = {
  simplified: string;
  pinyin: string;
  meaningVi: string;
};

export type AlignedSpan = {
  text: string;
  pairId: number | null;
  entry?: AlignEntry;
};

export type AlignedSentence = {
  hanzi: AlignedSpan[];
  pinyin: AlignedSpan[];
  vi: AlignedSpan[];
  pairCount: number;
};

// Curated 6-color WCAG AA (>= 4.5:1) palette harmonized with tone colors on both light and dark cards.
export const ALIGN_COLORS: Record<"light" | "dark", readonly string[]> = {
  light: [
    "#C03424", // vermilion
    "#0D7353", // jade
    "#1B57A8", // cobalt
    "#9C5605", // ochre
    "#7B3CA3", // plum
    "#AD2B63", // berry
  ],
  dark: [
    "#FF9680", // coral
    "#68E1B3", // mint jade
    "#7EC0FF", // sky blue
    "#F8C462", // soft gold
    "#D6A3FF", // lavender
    "#FF99C2", // rose
  ],
};

// High-frequency everyday HSK1 words/phrases that often appear in dialogue examples outside the lesson's 10 words.
const COMMON_ENTRIES: readonly AlignEntry[] = [
  { simplified: "是的", pinyin: "shì de", meaningVi: "vâng, đúng rồi" },
  { simplified: "好的", pinyin: "hǎo de", meaningVi: "vâng, được rồi" },
  { simplified: "没有", pinyin: "méi yǒu", meaningVi: "không có, không" },
  { simplified: "您好", pinyin: "nín hǎo", meaningVi: "xin chào" },
  { simplified: "欢迎", pinyin: "huān yíng", meaningVi: "chào mừng" },
  { simplified: "我们", pinyin: "wǒ men", meaningVi: "chúng tôi, chúng ta" },
  { simplified: "你们", pinyin: "nǐ men", meaningVi: "các bạn" },
  { simplified: "他们", pinyin: "tā men", meaningVi: "họ" },
  { simplified: "大家", pinyin: "dà jiā", meaningVi: "mọi người" },
  { simplified: "二十", pinyin: "èr shí", meaningVi: "hai mươi" },
  { simplified: "三十", pinyin: "sān shí", meaningVi: "ba mươi" },
  { simplified: "哪", pinyin: "nǎ", meaningVi: "nào" },
  { simplified: "您", pinyin: "nín", meaningVi: "anh, chị, ông, bà, bạn" },
  { simplified: "三", pinyin: "sān", meaningVi: "ba" },
  { simplified: "四", pinyin: "sì", meaningVi: "bốn" },
  { simplified: "五", pinyin: "wǔ", meaningVi: "năm" },
  { simplified: "六", pinyin: "liù", meaningVi: "sáu" },
  { simplified: "七", pinyin: "qī", meaningVi: "bảy" },
  { simplified: "八", pinyin: "bā", meaningVi: "tám" },
  { simplified: "九", pinyin: "jiǔ", meaningVi: "chín" },
  { simplified: "十", pinyin: "shí", meaningVi: "mười, mươi" },
];

// Conservative Tier-2 Vietnamese equivalents used ONLY when no exact gloss claimed the span.
const EXTRA_GLOSSES: Record<string, readonly string[]> = {
  叫: ["tên", "gọi là"],
  菜: ["thức ăn", "món ăn"],
  和: ["với"],
  工作: ["làm"],
  上班: ["bắt đầu"],
  那: ["vậy", "đó"],
  站: ["ga"],
  比: ["hơn"],
  根据: ["theo"],
  因此: ["vì vậy"],
  遍: ["lần"],
  钱: ["đồng"],
  十: ["mươi"],
  这里: ["ở đây"],
  那里: ["ở đó"],
  什么: ["cái gì"],
  怎么: ["như thế nào", "sao"],
  吗: ["phải không"],
  吧: ["nhé", "đi"],
  欢迎: ["chào mừng"],
  您好: ["xin chào"],
  是的: ["vâng", "đúng rồi"],
  好的: ["vâng", "được rồi"],
};

function isWordLetter(ch: string | undefined): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  if (
    (code >= 48 && code <= 57) || // 0-9
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    (code >= 0x00c0 && code <= 0x024f) || // Latin-1 Supplement + Extended-A/B
    (code >= 0x0300 && code <= 0x036f) || // Combining diacritical marks
    (code >= 0x1e00 && code <= 0x1eff) // Latin Extended Additional (Vietnamese)
  ) {
    return true;
  }
  return false;
}

function splitGlosses(meaningVi: string): string[] {
  return meaningVi
    .split(/[,;/()]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 1);
}

function findBoundaryMatches(
  textLower: string,
  phraseLower: string,
): [number, number][] {
  if (!phraseLower) return [];
  const hits: [number, number][] = [];
  let from = 0;
  while (from <= textLower.length - phraseLower.length) {
    const idx = textLower.indexOf(phraseLower, from);
    if (idx === -1) break;
    const end = idx + phraseLower.length;
    if (!isWordLetter(textLower[idx - 1]) && !isWordLetter(textLower[end])) {
      hits.push([idx, end]);
    }
    from = idx + 1;
  }
  return hits;
}

function overlaps(
  a: [number, number],
  used: readonly [number, number][],
): boolean {
  return used.some(([s, e]) => a[0] < e && a[1] > s);
}

function stripPinyinWithMap(pinyin: string): {
  norm: string;
  starts: number[];
  ends: number[];
} {
  let norm = "";
  const starts: number[] = [];
  const ends: number[] = [];
  for (let i = 0; i < pinyin.length; i++) {
    const ch = pinyin[i];
    const base = ch
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (const b of base) {
      if (b >= "a" && b <= "z") {
        norm += b;
        starts.push(i);
        ends.push(i + 1);
      }
    }
  }
  return { norm, starts, ends };
}

function normPinyinPlain(pinyin: string): string {
  return pinyin
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
}

function isHanzi(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 0x4e00 && code <= 0x9fff;
}

/**
 * Filter a full course vocabulary down to only the entries relevant to a list of example sentences.
 * Keeps primary lesson entries first so lesson meanings always take priority.
 */
export function collectSentenceEntries(
  examples: readonly { text: string }[],
  primaryWords: readonly AlignEntry[],
  fallbackWords: readonly AlignEntry[] = [],
): AlignEntry[] {
  const joined = examples.map((e) => e.text).join("\n");
  const seen = new Set<string>();
  const out: AlignEntry[] = [];
  for (const w of primaryWords) {
    if (!w.simplified || seen.has(w.simplified)) continue;
    seen.add(w.simplified);
    out.push(w);
  }
  for (const w of fallbackWords) {
    if (!w.simplified || seen.has(w.simplified)) continue;
    if (joined.includes(w.simplified)) {
      seen.add(w.simplified);
      out.push(w);
    }
  }
  return out;
}

/**
 * Synchronously align Hanzi words, Pinyin syllables, and Vietnamese meaning spans
 * into shared color-coded pairs (`pairId: 0..5`). Only verified Hanzi <-> Vietnamese
 * matches receive a color so learners never see false or orphan color labels.
 */
export function alignSentence(
  text: string,
  pinyin: string,
  translationVi: string,
  entries: readonly AlignEntry[],
): AlignedSentence {
  if (!text) {
    return {
      hanzi: [],
      pinyin: pinyin ? [{ text: pinyin, pairId: null }] : [],
      vi: translationVi ? [{ text: translationVi, pairId: null }] : [],
      pairCount: 0,
    };
  }

  // Merge entries with built-in common HSK1 phrases, keeping caller's primary entries first.
  const entryMap = new Map<string, AlignEntry>();
  for (const e of entries) {
    if (e.simplified && !entryMap.has(e.simplified)) {
      entryMap.set(e.simplified, e);
    }
  }
  for (const e of COMMON_ENTRIES) {
    if (!entryMap.has(e.simplified)) {
      entryMap.set(e.simplified, e);
    }
  }

  const dict = [...entryMap.values()].sort(
    (a, b) => b.simplified.length - a.simplified.length,
  );

  // 1. Greedy longest-match tokenization on Chinese text.
  type RawToken = {
    text: string;
    entry?: AlignEntry;
    zhStart: number;
    zhEnd: number;
    viSpan: [number, number] | null;
    pairId: number | null;
  };

  const tokens: RawToken[] = [];
  let pos = 0;
  let plainBuf = "";
  let plainStart = 0;

  const flushPlain = () => {
    if (plainBuf) {
      tokens.push({
        text: plainBuf,
        zhStart: plainStart,
        zhEnd: plainStart + plainBuf.length,
        viSpan: null,
        pairId: null,
      });
      plainBuf = "";
    }
  };

  while (pos < text.length) {
    let matched: AlignEntry | undefined;
    for (const item of dict) {
      if (text.startsWith(item.simplified, pos)) {
        matched = item;
        break;
      }
    }
    if (matched) {
      flushPlain();
      tokens.push({
        text: matched.simplified,
        entry: matched,
        zhStart: pos,
        zhEnd: pos + matched.simplified.length,
        viSpan: null,
        pairId: null,
      });
      pos += matched.simplified.length;
    } else {
      if (!plainBuf) plainStart = pos;
      plainBuf += text[pos];
      pos += 1;
    }
  }
  flushPlain();

  // 2. Two-pass longest-phrase-first Vietnamese alignment with Unicode word boundaries.
  const viLower = translationVi.toLowerCase();
  const usedVi: [number, number][] = [];

  type Candidate = {
    tokenIdx: number;
    phrase: string;
    relPos: number;
  };

  const runPass = (buildPhrases: (entry: AlignEntry) => string[]) => {
    const candidates: Candidate[] = [];
    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      if (!tok.entry || tok.viSpan) continue;
      const relPos = tok.zhStart / Math.max(1, text.length);
      for (const phrase of buildPhrases(tok.entry)) {
        candidates.push({ tokenIdx: idx, phrase, relPos });
      }
    }
    // Longest Vietnamese phrase first prevents short words ("ăn", "tên") from stealing parts of longer phrases ("thức ăn", "tên là").
    candidates.sort(
      (a, b) => b.phrase.length - a.phrase.length || a.tokenIdx - b.tokenIdx,
    );

    for (const c of candidates) {
      const tok = tokens[c.tokenIdx];
      if (tok.viSpan) continue;
      const hits = findBoundaryMatches(viLower, c.phrase).filter(
        (h) => !overlaps(h, usedVi),
      );
      if (!hits.length) continue;
      // If a phrase occurs multiple times in Vietnamese, pick the span proportionally closest to the Chinese token.
      hits.sort(
        (a, b) =>
          Math.abs(a[0] / Math.max(1, viLower.length) - c.relPos) -
          Math.abs(b[0] / Math.max(1, viLower.length) - c.relPos),
      );
      tok.viSpan = hits[0];
      usedVi.push(hits[0]);
    }
  };

  runPass((entry) => splitGlosses(entry.meaningVi));
  runPass((entry) =>
    (EXTRA_GLOSSES[entry.simplified] ?? []).map((s) => s.toLowerCase()),
  );

  // 3. Assign sequential color pairIds in left-to-right Chinese reading order (reusing color for identical repeated words).
  const wordColor = new Map<string, number>();
  let nextColor = 0;
  for (const tok of tokens) {
    if (!tok.viSpan || !tok.entry) continue;
    let color = wordColor.get(tok.entry.simplified);
    if (color === undefined) {
      color = nextColor++;
      wordColor.set(tok.entry.simplified, color);
    }
    tok.pairId = color;
  }

  // 4. Build Vietnamese spans in original text order.
  const viTagged = tokens
    .filter((t) => t.viSpan && t.pairId !== null)
    .map((t) => ({
      start: t.viSpan![0],
      end: t.viSpan![1],
      pairId: t.pairId!,
      entry: t.entry,
    }))
    .sort((a, b) => a.start - b.start);

  const viSpans: AlignedSpan[] = [];
  let viCursor = 0;
  for (const seg of viTagged) {
    if (seg.start > viCursor) {
      viSpans.push({
        text: translationVi.slice(viCursor, seg.start),
        pairId: null,
      });
    }
    viSpans.push({
      text: translationVi.slice(seg.start, seg.end),
      pairId: seg.pairId,
      entry: seg.entry,
    });
    viCursor = seg.end;
  }
  if (viCursor < translationVi.length) {
    viSpans.push({ text: translationVi.slice(viCursor), pairId: null });
  }

  // 5. Align Pinyin tokens in reading order to the exact same pairId as each Hanzi token.
  const pyTagged: {
    start: number;
    end: number;
    pairId: number;
    entry?: AlignEntry;
  }[] = [];

  if (pinyin) {
    const { norm, starts, ends } = stripPinyinWithMap(pinyin);
    let normCursor = 0;
    for (const tok of tokens) {
      if (tok.entry) {
        const needle = normPinyinPlain(tok.entry.pinyin);
        if (needle) {
          const found = norm.indexOf(needle, normCursor);
          // Guard against skipping far ahead across unrelated syllables.
          if (found !== -1 && found - normCursor <= 18) {
            const origStart = starts[found];
            const origEnd = ends[found + needle.length - 1];
            if (tok.pairId !== null) {
              pyTagged.push({
                start: origStart,
                end: origEnd,
                pairId: tok.pairId,
                entry: tok.entry,
              });
            }
            normCursor = found + needle.length;
          }
        }
      } else {
        // Count unmatched Hanzi characters so normCursor doesn't get stuck on earlier syllables.
        let hanziCount = 0;
        for (const ch of tok.text) {
          if (isHanzi(ch)) hanziCount++;
        }
        // Skip at least 1 letter per unmatched Hanzi only loosely; norm.indexOf forward window handles exact sync.
        if (hanziCount > 0 && normCursor < norm.length) {
          normCursor = Math.min(norm.length, normCursor + hanziCount);
        }
      }
    }
  }

  const pySpans: AlignedSpan[] = [];
  let pyCursor = 0;
  for (const seg of pyTagged) {
    if (seg.start < pyCursor) continue;
    if (seg.start > pyCursor) {
      pySpans.push({ text: pinyin.slice(pyCursor, seg.start), pairId: null });
    }
    pySpans.push({
      text: pinyin.slice(seg.start, seg.end),
      pairId: seg.pairId,
      entry: seg.entry,
    });
    pyCursor = seg.end;
  }
  if (pyCursor < pinyin.length) {
    pySpans.push({ text: pinyin.slice(pyCursor), pairId: null });
  }

  return {
    hanzi: tokens.map((t) => ({
      text: t.text,
      pairId: t.pairId,
      entry: t.entry,
    })),
    pinyin: pySpans,
    vi: viSpans,
    pairCount: nextColor,
  };
}
