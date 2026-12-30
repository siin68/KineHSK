import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import lessons from "../content/lessons.json";

const HANZI_ONLY = /^[\u4e00-\u9fff]+$/;
const HANZI_CHAR = /[\u4e00-\u9fff]/;

// High-frequency everyday single characters (particles, pronouns, core verbs)
// that occur standalone rather than inside compounds, ensuring realistic IME ordering.
const CORE_BOOST: Record<string, number> = {
  的: 9000,
  一: 8500,
  是: 8400,
  不: 8300,
  了: 8200,
  我: 8100,
  你: 8000,
  他: 7900,
  她: 7800,
  在: 7700,
  有: 7600,
  这: 7500,
  那: 7400,
  人: 7300,
  好: 7200,
  吗: 7100,
  吧: 7050,
  呢: 7000,
  啊: 6900,
  个: 6850,
  们: 6800,
  和: 6750,
  把: 6700,
  妈: 6650,
  马: 6600,
  爸: 6550,
  八: 6500,
  去: 6450,
  来: 6400,
  吃: 6350,
  喝: 6300,
  看: 6250,
  说: 6200,
  想: 6150,
  要: 6100,
  会: 6050,
  能: 6000,
  做: 5950,
  叫: 5900,
  买: 5850,
  很: 5800,
  也: 5750,
  都: 5700,
  没: 5650,
  请: 5600,
  对: 5550,
  多: 5500,
  少: 5450,
  大: 5400,
  小: 5350,
  上: 5300,
  下: 5250,
  中: 5200,
  国: 5150,
  家: 5100,
  水: 5050,
  茶: 5000,
  钱: 4950,
  两: 4900,
  几: 4850,
  哪: 4800,
  谁: 4750,
  女: 4700,
  男: 4650,
  书: 4600,
  字: 4550,
  学: 4500,
  生: 4450,
};

function normKey(numbered: string): string {
  return numbered
    .toLowerCase()
    .replace(/u:|ü/g, "v")
    .replace(/[^a-z1-5]/g, "");
}

function main() {
  const cvdictPath = resolve(process.cwd(), "content/cvdict/entries.tsv.gz");
  const raw = gunzipSync(readFileSync(cvdictPath)).toString("utf8");
  const rows = raw.split("\n").map((line) => line.split("\t"));

  // Proxy frequency from number of multi-character CVDICT compounds containing each character.
  const charFreq = new Map<string, number>();
  for (const r of rows) {
    const sim = r[0] || "";
    if ([...sim].length >= 2) {
      for (const ch of sim) {
        if (HANZI_CHAR.test(ch)) {
          charFreq.set(ch, (charFreq.get(ch) || 0) + 1);
        }
      }
    }
  }

  const topSingleChars = new Set(
    [...charFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 1800)
      .map(([ch]) => ch),
  );
  for (const ch of Object.keys(CORE_BOOST)) topSingleChars.add(ch);

  const lessonChars = new Set<string>();
  const map = new Map<string, Set<string>>();

  const add = (numbered: string, hanzi: string) => {
    const key = normKey(numbered);
    if (!key || !HANZI_ONLY.test(hanzi)) return;
    let bucket = map.get(key);
    if (!bucket) {
      bucket = new Set<string>();
      map.set(key, bucket);
    }
    bucket.add(hanzi);
  };

  // 1. Guarantee 100% of all curriculum words and their characters are indexed.
  for (const l of lessons) {
    for (const w of l.words) {
      add(w.pinyinNumbered, w.simplified);
      for (const ch of w.simplified) {
        if (HANZI_CHAR.test(ch)) lessonChars.add(ch);
      }
    }
  }

  // 2. Add single-character homophones from CVDICT (CC BY-SA 4.0) for authentic IME behavior.
  for (const r of rows) {
    const [sim, , , , , , , numbered] = r;
    if (!sim || !numbered || !HANZI_ONLY.test(sim)) continue;
    if (
      [...sim].length === 1 &&
      (lessonChars.has(sim) || topSingleChars.has(sim))
    ) {
      add(numbered, sim);
    }
  }

  const score = (hanzi: string) => {
    if ([...hanzi].length > 1) {
      // Compound word score: average of its characters + mild boost when typing multi-syllable Pinyin.
      let sum = 0;
      for (const ch of hanzi)
        sum += (CORE_BOOST[ch] || 0) + (charFreq.get(ch) || 0);
      return sum / [...hanzi].length;
    }
    return (CORE_BOOST[hanzi] || 0) + (charFreq.get(hanzi) || 0);
  };

  const out: Record<string, string> = {};
  for (const [k, set] of [...map.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    const sorted = [...set].sort(
      (a, b) => score(b) - score(a) || a.localeCompare(b),
    );
    out[k] = sorted.join(",");
  }

  const outPath = resolve(process.cwd(), "content/ime-lexicon.json");
  writeFileSync(outPath, JSON.stringify(out) + "\n", "utf8");
  console.log(
    `Generated content/ime-lexicon.json (${Object.keys(out).length} keys, ${Buffer.byteLength(JSON.stringify(out))} bytes)`,
  );
}

main();
