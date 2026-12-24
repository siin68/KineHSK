import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import source from "../../../content/cvdict/manifest.json";
import hskManifest from "../../../content/manifests/hsk-2025-11.json";
import radicals from "../../../content/radicals.json";
import { nfc, searchable, vietnamese } from "@/lib/normalization";
import { describeWordRadicals, type RadicalInfo } from "@/lib/tones";

type Row = [
  simplified: string,
  traditional: string,
  pinyin: string,
  meaningVi: string,
  classifiers: string,
  latin: string,
  glosses: string,
  numbered: string,
];

export type ReferenceWord = {
  simplified: string;
  traditional: string;
  pinyin: string;
  meaningVi: string;
  classifiers: string;
};

export type ReferencePage = {
  source: typeof source;
  items: ReferenceWord[];
  page: number;
  pages: number;
  total: number;
  exact: boolean;
  unavailable?: boolean;
};

async function readIndex() {
  const bytes = await readFile(
    join(process.cwd(), "content/cvdict/entries.tsv.gz"),
  );
  if (createHash("sha256").update(bytes).digest("hex") !== source.sha256)
    throw new Error("Sai mã băm CVDICT");
  const text = (await promisify(gunzip)(bytes)).toString("utf8");
  const rows = text.split("\n").map((line) => line.split("\t") as Row);
  if (rows.length !== source.entries || rows.some((row) => row.length !== 8))
    throw new Error("Sai định dạng CVDICT");
  return rows;
}

export type ReaderToken =
  | { kind: "plain"; text: string }
  | {
      kind: "word";
      text: string;
      traditional: string;
      pinyin: string;
      meaningVi: string;
      level: string | null;
      alternates: { pinyin: string; meaningVi: string }[];
      radicals: RadicalInfo[];
    };

export type ReaderAnalysis = {
  source: typeof source;
  tokens: ReaderToken[];
  stats: {
    totalWords: number;
    uniqueWords: number;
    hsk12: number;
    hsk34: number;
    hsk56: number;
    hsk79: number;
    other: number;
  };
  unavailable?: boolean;
};

// Only the immutable, public dictionary is shared between requests.
let index: Promise<Row[]> | undefined;
let lookupMap: Promise<Map<string, ReferenceWord[]>> | undefined;
const pageSize = 10;
const hskLevels = hskManifest.verifiedHeadwords as Record<string, string>;

async function getRows() {
  index ??= readIndex().catch((error) => {
    index = undefined;
    throw error;
  });
  return index;
}

async function getLookupMap() {
  lookupMap ??= getRows()
    .then((rows) => {
      const map = new Map<string, ReferenceWord[]>();
      for (const row of rows) {
        const entry: ReferenceWord = {
          simplified: row[0],
          traditional: row[1],
          pinyin: row[2],
          meaningVi: row[3],
          classifiers: row[4],
        };
        const add = (key: string) => {
          const list = map.get(key);
          if (!list) map.set(key, [entry]);
          else if (list.length < 4) list.push(entry);
        };
        add(row[0]);
        if (row[1] && row[1] !== row[0]) add(row[1]);
      }
      return map;
    })
    .catch((error) => {
      lookupMap = undefined;
      throw error;
    });
  return lookupMap;
}

export async function analyzeChineseText(
  rawText: string,
): Promise<ReaderAnalysis> {
  const text = nfc(rawText).slice(0, 1200);
  const emptyStats = {
    totalWords: 0,
    uniqueWords: 0,
    hsk12: 0,
    hsk34: 0,
    hsk56: 0,
    hsk79: 0,
    other: 0,
  };
  if (!text.trim()) return { source, tokens: [], stats: emptyStats };

  let dict: Map<string, ReferenceWord[]>;
  try {
    dict = await getLookupMap();
  } catch {
    console.error("Không thể nạp chỉ mục CVDICT cho Phòng đọc");
    return { source, tokens: [], stats: emptyStats, unavailable: true };
  }

  const chars = Array.from(text);
  const tokens: ReaderToken[] = [];
  const unique = new Set<string>();
  const stats = { ...emptyStats };
  let plainBuf = "";

  const flushPlain = () => {
    if (plainBuf) {
      tokens.push({ kind: "plain", text: plainBuf });
      plainBuf = "";
    }
  };

  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    if (!/\p{Script=Han}/u.test(ch)) {
      plainBuf += ch;
      i++;
      continue;
    }
    flushPlain();
    // Forward Maximum Matching up to 8 characters against the 122k CVDICT index.
    let matchedLen = 1;
    let entries: ReferenceWord[] | undefined;
    const maxLen = Math.min(8, chars.length - i);
    for (let len = maxLen; len >= 1; len--) {
      const slice = chars.slice(i, i + len).join("");
      const hit = dict.get(slice);
      if (hit && hit.length > 0) {
        matchedLen = len;
        entries = hit;
        break;
      }
    }
    const wordText = chars.slice(i, i + matchedLen).join("");
    const primary = entries?.[0];
    const simplifiedKey = primary?.simplified || wordText;
    const level = hskLevels[simplifiedKey] ?? hskLevels[wordText] ?? null;
    tokens.push({
      kind: "word",
      text: wordText,
      traditional: primary?.traditional || wordText,
      pinyin: primary?.pinyin || "",
      meaningVi: primary?.meaningVi || "Chưa có mục từ trong CVDICT.",
      level,
      alternates: (entries?.slice(1, 3) || []).map((e) => ({
        pinyin: e.pinyin,
        meaningVi: e.meaningVi,
      })),
      radicals: describeWordRadicals(simplifiedKey, radicals),
    });

    stats.totalWords++;
    if (!unique.has(simplifiedKey)) {
      unique.add(simplifiedKey);
      if (level === "1" || level === "2") stats.hsk12++;
      else if (level === "3" || level === "4") stats.hsk34++;
      else if (level === "5" || level === "6") stats.hsk56++;
      else if (level === "7–9") stats.hsk79++;
      else stats.other++;
    }
    i += matchedLen;
  }
  flushPlain();
  stats.uniqueWords = unique.size;

  return { source, tokens, stats };
}

export async function lookupReference(
  query: string,
  requestedPage: number,
  local: { word: { simplified: string }; pinyin: string }[],
): Promise<ReferencePage> {
  const raw = nfc(query).replace(/\s+/g, "");
  const py = searchable(raw);
  const vi = vietnamese(raw);
  const empty = {
    source,
    items: [],
    total: 0,
    pages: 0,
    page: 1,
    exact: false,
  };
  if (!raw || raw.includes("|") || !/[\p{L}\p{N}%]/u.test(raw)) return empty;
  let rows: Row[];
  try {
    index ??= readIndex().catch((error) => {
      index = undefined;
      throw error;
    });
    rows = await index;
  } catch {
    console.error("Không thể nạp chỉ mục CVDICT");
    return { ...empty, unavailable: true };
  }
  const shown = new Set(
    local.map(
      (s) => s.word.simplified + "\t" + nfc(s.pinyin).replace(/\s+/g, ""),
    ),
  );
  const byHeadword = /\p{Script=Han}/u.test(raw);
  const accented = raw.replace(/['·]/g, "");
  const numbered = accented.replaceAll("u:", "v").replaceAll("ü", "v");
  const whole = "|" + vi + "|",
    start = "|" + vi;
  // Match whole expressions before prefixes. Keep alternate tones discoverable.
  const groups: Row[][] = [[], [], [], [], [], [], []];
  let directMatch = false;
  for (const row of rows) {
    const simple = row[0],
      trad = row[1],
      latin = row[5],
      glosses = row[6];
    let rank: number;
    if (simple === raw || trad === raw) rank = 0;
    else if (byHeadword) {
      if (simple.startsWith(raw) || trad.startsWith(raw)) rank = 3;
      else if (simple.includes(raw) || trad.includes(raw)) rank = 4;
      else continue;
    } else if (latin === py) {
      rank =
        row[7] === numbered ||
        row[2].toLowerCase().replaceAll(" ", "") === accented
          ? 0
          : 1;
    } else {
      const at = glosses.indexOf(vi);
      if (
        at === 1 &&
        glosses.startsWith(whole) &&
        vietnamese(row[3]).startsWith(vi)
      )
        rank = 1;
      else if (at >= 0 && glosses.includes(whole)) rank = 2;
      else if (at === 1 && vi.length >= 2 && glosses.startsWith(start))
        rank = 3;
      else if (py.length >= 2 && latin.startsWith(py)) rank = 4;
      else if (at >= 0 && vi.length >= 3) rank = 5;
      else if (py.length >= 3 && latin.includes(py)) rank = 6;
      else continue;
    }
    if (rank <= 2) directMatch = true;
    if (
      shown.size &&
      shown.has(simple + "\t" + row[2].toLowerCase().replaceAll(" ", ""))
    )
      continue;
    groups[rank].push(row);
  }
  // Accent folding can join pieces of unrelated words (e.g. "từ lãnh đạo"
  // for "tủ lạnh"). Only fall back to partial matches inside secondary
  // definitions when there is no exact match.
  if (directMatch && !byHeadword) groups.length = 5;
  const total = groups.reduce((count, group) => count + group.length, 0);
  const pages = Math.ceil(total / pageSize);
  const page = Math.min(requestedPage, pages || 1);
  const items: ReferenceWord[] = [];
  let offset = (page - 1) * pageSize;
  for (const group of groups) {
    if (offset >= group.length) {
      offset -= group.length;
      continue;
    }
    for (const [
      simplified,
      traditional,
      pinyin,
      meaningVi,
      classifiers,
    ] of group.slice(offset, offset + pageSize - items.length))
      items.push({ simplified, traditional, pinyin, meaningVi, classifiers });
    offset = 0;
    if (items.length === pageSize) break;
  }
  return {
    source,
    items,
    total,
    pages,
    page,
    exact: groups.slice(0, 3).some((g) => g.length > 0),
  };
}
