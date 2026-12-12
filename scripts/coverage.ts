import "dotenv/config";
import { db } from "../src/server/repositories/db";
import legacy from "../content/manifests/legacy.json";
import current from "../content/manifests/hsk-2025-11.json";
import { coverage } from "../src/server/services/catalog";
async function main() {
  const data = await coverage();
  const levels = await db.wordSense.findMany({
    where: { reviewStatus: "PUBLISHED" },
    select: {
      level: true,
      tag: true,
      word: {
        select: {
          simplified: true,
          characters: {
            select: { character: { select: { strokeDataRef: true } } },
          },
        },
      },
      examples: { select: { audioAssetId: true } },
      lessons: {
        where: { version: { activeFor: { status: "PUBLISHED" } } },
        select: { lessonVersionId: true },
      },
    },
  });
  const tracks = Object.fromEntries(
    [...new Set(levels.map((l) => l.tag))].map((track) => {
      const items = levels.filter((l) => l.tag === track);
      return [
        track,
        {
          senses: items.length,
          withExamples: items.filter((i) => i.examples.length).length,
          allCharactersWritable: items.filter(
            (i) =>
              i.word.characters.length &&
              i.word.characters.every((c) => c.character.strokeDataRef),
          ).length,
          withAudioFiles: items.filter((i) =>
            i.examples.some((e) => e.audioAssetId),
          ).length,
          lessons: new Set(
            items.flatMap((x) => x.lessons.map((l) => l.lessonVersionId)),
          ).size,
        },
      ];
    }),
  );
  const standards = [current, legacy].map((m) => {
    const dictionary: Record<string, string> = m.verifiedHeadwords;
    return {
      standard: m.standardVersion,
      levels: m.levels.map((level) => {
        const group = levels.filter(
          (w) => dictionary[w.word.simplified] === level,
        );
        return {
          level,
          senses: group.length,
          withExample: group.filter((w) => w.examples.length).length,
          withAllStrokes: group.filter(
            (w) =>
              w.word.characters.length &&
              w.word.characters.every((c) => c.character.strokeDataRef),
          ).length,
          withAudioFile: group.filter((w) =>
            w.examples.some((e) => e.audioAssetId),
          ).length,
        };
      }),
    };
  });
  console.log(
    JSON.stringify(
      {
        ...data,
        tracks,
        standards,
        completeHSK: false,
        independentReview: false,
      },
      null,
      2,
    ),
  );
}
main().finally(() => db.$disconnect());
