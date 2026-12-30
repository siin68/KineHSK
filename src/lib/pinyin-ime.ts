export type ImeCandidate = {
  hanzi: string;
  numbered: string;
  exact: boolean;
};

export type ImeSplit = {
  committed: string;
  buffer: string;
};

const TONE_MAP: Record<string, [string, string]> = {
  ā: ["a", "1"],
  á: ["a", "2"],
  ǎ: ["a", "3"],
  à: ["a", "4"],
  ē: ["e", "1"],
  é: ["e", "2"],
  ě: ["e", "3"],
  è: ["e", "4"],
  ī: ["i", "1"],
  í: ["i", "2"],
  ǐ: ["i", "3"],
  ì: ["i", "4"],
  ō: ["o", "1"],
  ó: ["o", "2"],
  ǒ: ["o", "3"],
  ò: ["o", "4"],
  ū: ["u", "1"],
  ú: ["u", "2"],
  ǔ: ["u", "3"],
  ù: ["u", "4"],
  ǖ: ["v", "1"],
  ǘ: ["v", "2"],
  ǚ: ["v", "3"],
  ǜ: ["v", "4"],
  ü: ["v", ""],
};

const PINYIN_TAIL_RE = /([a-zA-ZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüÜ'’\s1-5]+)$/;

/**
 * Split an input string into already-committed prefix (e.g. Hanzi) and active
 * trailing Pinyin composition buffer.
 */
export function splitPinyinBuffer(raw: string): ImeSplit {
  if (!raw) return { committed: "", buffer: "" };
  const match = PINYIN_TAIL_RE.exec(raw);
  if (!match) return { committed: raw, buffer: "" };
  const tail = match[1];
  // Require at least one Pinyin letter so bare spaces or digits don't open the IME.
  if (!/[a-zA-ZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüÜ]/.test(tail)) {
    return { committed: raw, buffer: "" };
  }
  // Keep leading whitespace outside the active buffer if user typed Hanzi + space + pinyin.
  const leadingSpace = /^\s+/.exec(tail)?.[0] ?? "";
  const committedLen = raw.length - tail.length + leadingSpace.length;
  return {
    committed: raw.slice(0, committedLen),
    buffer: raw.slice(committedLen),
  };
}

/**
 * Convert typed Pinyin (plain `ba`, numbered `ba3`, tone-marked `bǎ`,
 * compound `nǐ hǎo` / `ni3hao3` / `nihao`, or `nü3` / `nv3`) into:
 * - `latin`: tone-stripped lowercase key (`nihao`, `nv`)
 * - `numbered`: numbered tone pattern (`ni3hao3`, `ba3`) if user supplied tones, else `null`
 */
export function normalizeImeQuery(buffer: string): {
  latin: string;
  numbered: string | null;
} {
  const nfc = buffer.normalize("NFC").toLowerCase().replace(/u:/g, "v");
  let hasTone = false;
  // Split on spaces or apostrophes first so tone marks attach to the end of each syllable.
  const chunks = nfc.split(/[\s'’]+/).filter(Boolean);
  const numberedParts: string[] = [];
  let latin = "";

  for (const chunk of chunks) {
    let curLetters = "";
    let curTone = "";
    for (const ch of chunk) {
      if (ch >= "1" && ch <= "5") {
        hasTone = true;
        if (curLetters) {
          numberedParts.push(curLetters + ch);
          latin += curLetters;
          curLetters = "";
          curTone = "";
        }
        continue;
      }
      const mapped = TONE_MAP[ch];
      if (mapped) {
        curLetters += mapped[0];
        if (mapped[1]) {
          curTone = mapped[1];
          hasTone = true;
        }
        continue;
      }
      if (ch >= "a" && ch <= "z") {
        curLetters += ch;
      }
    }
    if (curLetters) {
      latin += curLetters;
      numberedParts.push(curLetters + curTone);
    }
  }

  return {
    latin,
    numbered: hasTone ? numberedParts.join("") : null,
  };
}

export type ImeIndex = {
  byNumbered: Map<string, string[]>;
  byLatin: Map<string, { hanzi: string; numbered: string }[]>;
  latinKeys: string[];
};

/** Build a fast in-memory lookup index from a compact numbered-pinyin -> comma-hanzi lexicon. */
export function buildImeIndex(lexicon: Record<string, string>): ImeIndex {
  const byNumbered = new Map<string, string[]>();
  const byLatin = new Map<string, { hanzi: string; numbered: string }[]>();

  for (const [numbered, csv] of Object.entries(lexicon)) {
    const chars = csv.split(",").filter(Boolean);
    if (!chars.length) continue;
    byNumbered.set(numbered, chars);

    const latin = numbered.replace(/[1-5]/g, "");
    let bucket = byLatin.get(latin);
    if (!bucket) {
      bucket = [];
      byLatin.set(latin, bucket);
    }
    for (const hanzi of chars) {
      if (!bucket.some((x) => x.hanzi === hanzi)) {
        bucket.push({ hanzi, numbered });
      }
    }
  }

  const latinKeys = [...byLatin.keys()].sort(
    (a, b) => a.length - b.length || a.localeCompare(b),
  );
  return { byNumbered, byLatin, latinKeys };
}

/**
 * Look up Hanzi candidates for an active Pinyin buffer.
 * Supports plain Pinyin (`ba`, `nihao`), tone numbers (`ba3`, `ni3hao3`),
 * tone marks (`bǎ`, `nǐ hǎo`), `v`/`ü` (`nv3`, `nǚ`), and incremental prefix typing.
 */
export function lookupImeCandidates(
  index: ImeIndex,
  buffer: string,
  limit = 10,
): ImeCandidate[] {
  const { latin, numbered } = normalizeImeQuery(buffer);
  if (!latin) return [];

  const out: ImeCandidate[] = [];
  const seen = new Set<string>();
  const push = (hanzi: string, num: string, exact: boolean) => {
    if (seen.has(hanzi) || out.length >= limit) return;
    seen.add(hanzi);
    out.push({ hanzi, numbered: num, exact });
  };

  // 1. Exact tone-matched lookup (e.g. `ba3`, `bǎ`, `ni3hao3`, `nǐhǎo`).
  if (numbered) {
    const direct = index.byNumbered.get(numbered);
    if (direct) {
      for (const h of direct) push(h, numbered, true);
    }
    // Also match neutral-tone 5 when last syllable omitted tone (e.g. `shénme` -> `shen2me` matching `shen2me5`).
    const withNeutral = index.byNumbered.get(numbered + "5");
    if (withNeutral) {
      for (const h of withNeutral) push(h, numbered + "5", true);
    }
    // Also match any numbered key whose prefix starts with `numbered` (e.g. `ni3h` -> `ni3hao3`).
    if (out.length < limit) {
      for (const [key, list] of index.byNumbered) {
        if (key.startsWith(numbered) && key !== numbered) {
          for (const h of list) push(h, key, false);
          if (out.length >= limit) break;
        }
      }
    }
  }

  // 2. Exact tone-less lookup (e.g. `ba` -> all tones of ba; `nihao` -> 你好).
  if (!numbered || out.length === 0) {
    const exactLatin = index.byLatin.get(latin);
    if (exactLatin) {
      // Multi-char words first when latin length >= 4, otherwise natural frequency order.
      for (const item of exactLatin) {
        push(item.hanzi, item.numbered, true);
      }
    }
  }

  // 3. Prefix completion for partial typing (e.g. `niha` -> 你好, `gaox` -> 高兴).
  if (out.length < limit && latin.length >= 2) {
    for (const key of index.latinKeys) {
      if (key.length <= latin.length || !key.startsWith(latin)) continue;
      const list = index.byLatin.get(key);
      if (!list) continue;
      for (const item of list) {
        push(item.hanzi, item.numbered, false);
        if (out.length >= limit) break;
      }
      if (out.length >= limit) break;
    }
  }

  // 4. First-syllable fallback for unseen multi-syllable input (e.g. `wohen` -> allows picking `我` first, leaving `hen`!).
  if (out.length < limit && latin.length >= 3) {
    for (let len = Math.min(latin.length - 1, 6); len >= 1; len--) {
      const prefix = latin.slice(0, len);
      const list = index.byLatin.get(prefix);
      if (!list) continue;
      for (const item of list) {
        if ([...item.hanzi].length === 1) {
          push(item.hanzi, item.numbered, false);
          if (out.length >= limit) break;
        }
      }
      if (out.length >= limit) break;
    }
  }

  return out;
}

/**
 * Commit a chosen Hanzi candidate into the raw input value.
 * If the candidate only consumed a leading syllable of a longer Pinyin buffer (e.g. `wohen` -> `我`),
 * keep the remaining Pinyin (`hen`) in the box so the user can immediately select the next character!
 */
export function applyImeCandidate(
  raw: string,
  candidate: ImeCandidate,
): string {
  const { committed, buffer } = splitPinyinBuffer(raw);
  if (!buffer) return raw + candidate.hanzi;

  const { latin } = normalizeImeQuery(buffer);
  const candLatin = candidate.numbered.replace(/[1-5]/g, "");

  // If the candidate matches the full buffer or is a prefix completion of it, consume the whole buffer.
  if (
    candidate.exact ||
    candLatin.startsWith(latin) ||
    latin.length <= candLatin.length
  ) {
    return committed + candidate.hanzi;
  }

  // Otherwise (e.g., buffer = `wohen`, candidate = `我` (`wo`)), consume only the matched leading syllable!
  if (latin.startsWith(candLatin)) {
    const rest = latin.slice(candLatin.length);
    return committed + candidate.hanzi + rest;
  }

  return committed + candidate.hanzi;
}
