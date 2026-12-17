import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { convert } from "pinyin-pro";
import { searchable, vietnamese } from "../src/lib/normalization";

const revision = "c379d909e308343a247e51619f7839a2060a271c";
const source =
  "https://raw.githubusercontent.com/ph0ngp/CVDICT/" + revision + "/CVDICT.u8";
const expected =
  "4dde4b204193efa9c192d7f7daeab1bb579c8ccd7c41ed90d1b6caee22ba0948";
const digest = (data: Buffer) =>
  createHash("sha256").update(data).digest("hex");

async function download() {
  const response = await fetch(source);
  if (!response.ok) throw new Error("CVDICT HTTP " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

// CEDICT uses u: for ü and 5 for neutral tones. Preserve initials of names.
const syllables = new Map<string, string>();
function marked(raw: string) {
  return raw
    .split(/\s+/)
    .map((part) => {
      if (!/[1-5]$/.test(part)) return part;
      const known = syllables.get(part);
      if (known) return known;
      const normalized = part
        .toLowerCase()
        .replaceAll("u:", "ü")
        .replace(/5$/, "");
      let result = convert(normalized, { format: "numToSymbol" });
      if (/^[A-Z]/.test(part))
        result = result.charAt(0).toUpperCase() + result.slice(1);
      if (/\d/.test(result)) throw new Error("Pinyin không hợp lệ " + part);
      syllables.set(part, result);
      return result;
    })
    .join(" ");
}

function formatGloss(text: string) {
  return text
    .replace(/(?:[\p{Script=Han}]+)\|(?=[\p{Script=Han}])/gu, "")
    .replace(
      /\[([a-zA-Z:1-5 ]+)\]/g,
      (_, value: string) =>
        " (" + marked(value.replace(/([1-5])(?=[a-z])/gi, "$1 ")) + ")",
    )
    .replace(/\bLT:\s*/g, "Lượng từ ")
    .trim();
}

async function pack() {
  const file = process.argv[2]
    ? await readFile(process.argv[2])
    : await download();
  if (digest(file) !== expected) throw new Error("Sai mã SHA-256 của CVDICT");
  const lines = file.toString("utf8").normalize("NFC").split(/\r?\n/);
  const headwords = new Set<string>();
  const records: { line: string; head: string; secondary: boolean }[] = [];
  const usage = new Map<string, number>();
  for (const raw of lines) {
    if (!raw || raw.startsWith("#")) continue;
    // One malformed pair of brackets in Phong Phan's 1.0.1 snapshot.
    const line = raw.replace(
      "[[Ao4 zhou1 Guang3 bo1 Dian4 tai2] ]",
      "[Ao4 zhou1 Guang3 bo1 Dian4 tai2]",
    );
    const match = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/$/.exec(line);
    if (!match || line.includes("\t")) throw new Error("Sai định dạng " + line);
    const [, traditional, simplified, reading, translation] = match;
    const glosses: string[] = [],
      classifiers: string[] = [];
    for (const part of translation.split("/")) {
      const classifier = /^(?:LT|Lượng từ):\s*(.+)$/i.exec(part);
      if (classifier) classifiers.push(formatGloss(classifier[1]));
      else if (part.trim()) glosses.push(formatGloss(part));
    }
    if (!glosses.length) throw new Error("Thiếu nghĩa " + simplified);
    headwords.add(simplified);
    const pinyin = marked(reading);
    for (const ch of simplified) usage.set(ch, (usage.get(ch) ?? 0) + 1);
    const terms = glosses
      .flatMap((g) => g.replace(/\([^()]*\)/g, " ").split(/[,;]/))
      .map(vietnamese)
      .filter(Boolean);
    const lineData = [
      simplified,
      traditional,
      pinyin,
      glosses.join(" · "),
      classifiers.join(", "),
      searchable(pinyin),
      "|" + terms.join("|") + "|",
      reading.toLowerCase().replaceAll("u:", "v").replaceAll(" ", ""),
    ].join("\t");
    records.push({
      line: lineData,
      head: simplified,
      secondary:
        /^(biến thể|viết tắt|cổ tự|họ |tên |\(cổ|dạng cũ|[A-Z]-\d)/i.test(
          glosses[0],
        ),
    });
  }
  if (records.length !== 122597 || headwords.size !== 119044)
    throw new Error("Số mục từ thay đổi");
  // Break ties with the frequency of the least common character in this dictionary.
  const sorted = records
    .map((r) => ({
      ...r,
      frequency: Math.min(...Array.from(r.head, (ch) => usage.get(ch)!)),
    }))
    .sort(
      (a, b) =>
        Number(a.secondary) - Number(b.secondary) ||
        a.head.length - b.head.length ||
        b.frequency - a.frequency,
    );
  const compressed = gzipSync(
    Buffer.from(sorted.map((r) => r.line).join("\n")),
    { level: 9 },
  );
  const manifest = {
    name: "CVDICT",
    author: "Phong Phan",
    version: "1.0.1",
    revision,
    source,
    sourceSha256: expected,
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    derivedFrom: "CC-CEDICT · MDBG, CEDICT © 1997, 1998 Paul Andrew Denisowski",
    origin: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
    changes:
      "Chuyển Pinyin sang dấu thanh, chuẩn hóa tham chiếu chữ, tách lượng từ, sửa ngoặc và lập chỉ mục.",
    entries: records.length,
    headwords: headwords.size,
    sha256: digest(compressed),
  };
  await mkdir("content/cvdict", { recursive: true });
  await writeFile("content/cvdict/entries.tsv.gz", compressed);
  await writeFile(
    "content/cvdict/manifest.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  console.log(
    manifest.entries,
    manifest.headwords,
    compressed.length,
    manifest.sha256,
  );
}
void pack();
