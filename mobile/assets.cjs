// Use only public material, never the generated questions or their answer keys.
const fs = require("node:fs");
const path = require("node:path");
fs.mkdirSync("generated", { recursive: true });
const host =
  process.env.EXPO_PUBLIC_KINE_ORIGIN === "http://localhost:3100"
    ? "http://localhost:3100"
    : "https://kine-hsk.vercel.app";
fs.writeFileSync(
  "generated/origin.ts",
  "export const host=" + JSON.stringify(host) + ";",
);
const sharp = require(
  require.resolve("sharp", {
    paths: [require.resolve("next", { paths: [".."] })],
  }),
);
const levels =
  require("../content/manifests/hsk-2025-11.json").verifiedHeadwords;
const lessons = require("../content/lessons.json").map(
  ({ slug, title, objective, track, grammar, words, examples }) => {
    const grades = words.map((w) => levels[w.simplified]);
    const level =
      track !== "hsk"
        ? ""
        : grades.includes("7–9")
          ? "7–9"
          : String(Math.max(...grades.map((n) => Number(n || 0))));
    return {
      slug,
      title,
      objective,
      track,
      level,
      grammar,
      examples,
      words: words.map(({ simplified, pinyin, meaningVi }) => ({
        simplified,
        pinyin,
        meaningVi,
      })),
    };
  },
);
fs.mkdirSync("generated/audio", { recursive: true });
fs.writeFileSync("generated/catalog.json", JSON.stringify(lessons));
const clips = require("../content/mandarin.json").map((id) => {
  if (!Number.isInteger(id)) throw Error("Invalid recording ID");
  fs.copyFileSync(
    "../public/audio/zh-v1/" + id + ".mp3",
    "generated/audio/" + id + ".mp3",
  );
  return id + ':require("./audio/' + id + '.mp3")';
});
fs.writeFileSync(
  "generated/audio.js",
  "module.exports={" + clips.join(",") + "};",
);
fs.writeFileSync(
  "generated/audio.d.ts",
  "declare const files:Record<number,number>;export default files;",
);

// Clean up legacy uncompressed assets if present from previous builds.
for (const old of [
  "generated/ink.json",
  "generated/song-li.png",
  "generated/great-wall.png",
  "generated/lantern-night.png",
]) {
  if (fs.existsSync(old)) fs.unlinkSync(old);
}

const svg = fs.readFileSync("../public/kine.svg", "utf8");
async function raster(name, source) {
  await sharp(Buffer.from(source), { density: 2048 })
    .resize(1024, 1024)
    .png()
    .toFile("generated/" + name + ".png");
}
async function optimizeBackdrop(name) {
  await sharp("../public/" + name + ".png")
    .resize({ width: 1280, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile("generated/" + name + ".webp");
}

Promise.all([
  raster("icon", svg),
  raster(
    "book",
    svg.replace(/<rect[^>]*\/>/, "").replace("0 0 48 48", "-10 -10 68 68"),
  ),
  raster("splash", svg.replace("0 0 48 48", "-80 -80 208 208")),
  ...["song-li", "great-wall", "lantern-night"].map(optimizeBackdrop),
]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

fs.copyFileSync(
  "../src/features/dictionary/handwriting.ts",
  "generated/handwriting.ts",
);
fs.copyFileSync("../src/lib/contrast.ts", "generated/contrast.ts");
fs.copyFileSync("../src/lib/tones.ts", "generated/tones.ts");
fs.copyFileSync("../src/lib/families.ts", "generated/families.ts");
fs.copyFileSync("../src/lib/reflex.ts", "generated/reflex.ts");
fs.copyFileSync("../src/lib/dialogue.ts", "generated/dialogue.ts");
fs.copyFileSync("../src/lib/stroke-order.ts", "generated/stroke-order.ts");
fs.copyFileSync("../src/lib/meaning-align.ts", "generated/meaning-align.ts");
fs.copyFileSync("../src/lib/pinyin-ime.ts", "generated/pinyin-ime.ts");
fs.copyFileSync("../src/lib/roadmap-path.ts", "generated/roadmap-path.ts");
fs.copyFileSync("../content/ime-lexicon.json", "generated/ime-lexicon.json");
fs.copyFileSync("../content/radicals.json", "generated/radicals.json");
fs.copyFileSync("../content/speaking.json", "generated/speaking.json");
// Bundle stroke paths & medians for all curriculum Hanzi so auto-writing runs 100% offline.
const strokeChars = new Set(
  lessons.flatMap((l) =>
    l.words.flatMap((w) =>
      [...w.simplified].filter((c) => /[\u4e00-\u9fff]/.test(c)),
    ),
  ),
);
const strokesMap = {};
for (const ch of strokeChars) {
  const src = "../public/strokes/2.0.1/" + ch + ".json";
  if (fs.existsSync(src)) {
    const raw = JSON.parse(fs.readFileSync(src, "utf8"));
    strokesMap[ch] = { strokes: raw.strokes, medians: raw.medians };
  }
}
fs.writeFileSync("generated/strokes.json", JSON.stringify(strokesMap));
// Bundle the binary template file directly as an Expo asset instead of base64 JSON in JS.
fs.copyFileSync("../public/handwriting-v1.bin", "generated/handwriting.bin");

const notices = [
  "../public/ARPHICPL.TXT",
  "../docs/THIRD_PARTY_NOTICES.md",
  "../android/app/src/main/assets/Apache-2.0.txt",
];
fs.mkdirSync("generated/notices", { recursive: true });
for (const f of notices)
  fs.copyFileSync(f, "generated/notices/" + path.basename(f));
const licenses = [];
for (const name of Object.keys(require("./package.json").dependencies)) {
  const dir = "node_modules/" + name;
  const file = fs.readdirSync(dir).find((n) => /^licen[cs]e(\..+)?$/i.test(n));
  if (file)
    licenses.push(name + "\n" + fs.readFileSync(dir + "/" + file, "utf8"));
}
fs.writeFileSync("generated/notices/OPEN_SOURCE.txt", licenses.join("\n\n"));
