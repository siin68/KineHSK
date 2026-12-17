import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import source from "../../../content/cvdict/manifest.json";
import { nfc, searchable, vietnamese } from "@/lib/normalization";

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

// Only the immutable, public dictionary is shared between requests.
let index: Promise<Row[]> | undefined;
const pageSize = 10;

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
