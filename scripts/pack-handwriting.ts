import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  encodeStrokes,
  type Stroke,
} from "../src/features/dictionary/handwriting";

const root = "node_modules/hanzi-writer-data";
const names = readdirSync(root)
  .filter((file) => /^\p{Script=Han}\.json$/u.test(file))
  .sort();
const parts = [
  Buffer.from(
    "KineHSK ink v1 " +
      names.length +
      " | 2026-12-17: KineHSK resampled and quantized stroke medians from hanzi-writer-data 2.0.1 / Make Me a Hanzi. © 1999 Arphic Technology Co., Ltd. Freely redistributable under the Arphic Public License (/ARPHICPL.TXT), no warranty.\n",
  ),
];
let max = 0;
for (const file of names) {
  const { medians }: { medians: Stroke[] } = JSON.parse(
    readFileSync(join(root, file), "utf8"),
  );
  if (!medians.length || medians.length > 255 || medians.some((s) => !s.length))
    throw Error("Thiếu nét " + file);
  max = Math.max(max, medians.length);
  const header = Buffer.alloc(5);
  header.writeUInt32BE(file.codePointAt(0)!);
  header[4] = medians.length;
  const bytes = encodeStrokes(medians.map((s) => s.map(([x, y]) => [x, -y])));
  parts.push(header, Buffer.from(bytes));
}
const packed = Buffer.concat(parts);
writeFileSync("public/handwriting-v1.bin", packed);
console.log(
  names.length,
  max,
  packed.length,
  createHash("sha256").update(packed).digest("hex"),
);
