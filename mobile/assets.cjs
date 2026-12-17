// Use only public material, never the generated questions or their answer keys.
const fs = require("node:fs");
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
for (const n of ["song-li", "great-wall", "lantern-night"])
  fs.copyFileSync("../public/" + n + ".png", "generated/" + n + ".png");
const svg = fs.readFileSync("../public/kine.svg", "utf8");
async function raster(name, source) {
  await sharp(Buffer.from(source), { density: 2048 })
    .resize(1024, 1024)
    .png()
    .toFile("generated/" + name + ".png");
}
Promise.all([
  raster("icon", svg),
  raster(
    "book",
    svg.replace(/<rect[^>]*\/>/, "").replace("0 0 48 48", "-10 -10 68 68"),
  ),
  raster("splash", svg.replace("0 0 48 48", "-80 -80 208 208")),
]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
fs.copyFileSync(
  "../src/features/dictionary/handwriting.ts",
  "generated/handwriting.ts",
);
fs.writeFileSync(
  "generated/ink.json",
  JSON.stringify({
    data: fs.readFileSync("../public/handwriting-v1.bin", "base64"),
  }),
);
const notices = [
  "../public/ARPHICPL.TXT",
  "../docs/THIRD_PARTY_NOTICES.md",
  "../android/app/src/main/assets/Apache-2.0.txt",
];
fs.mkdirSync("generated/notices", { recursive: true });
for (const f of notices)
  fs.copyFileSync(f, "generated/notices/" + require("node:path").basename(f));
const licenses = [];
for (const name of Object.keys(require("./package.json").dependencies)) {
  const dir = "node_modules/" + name;
  const file = fs.readdirSync(dir).find((n) => /^licen[cs]e(\..+)?$/i.test(n));
  if (file)
    licenses.push(name + "\n" + fs.readFileSync(dir + "/" + file, "utf8"));
}
fs.writeFileSync("generated/notices/OPEN_SOURCE.txt", licenses.join("\n\n"));
