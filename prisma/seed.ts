import "dotenv/config";
import { existsSync, readFileSync, copyFileSync, mkdirSync } from "node:fs";
import usage from "../content/usage.json";
import lessons from "../content/lessons.json";
import radicals from "../content/radicals.json";
import manifest from "../content/manifests/hsk-2025-11.json";
import { db, json, lock } from "../src/server/repositories/db";
import { digest } from "../src/server/services/security";
import { tracks } from "../src/lib/validation";
import { searchable, vietnamese } from "../src/lib/normalization";
import { questions } from "./questions";
import { lessonBody } from "../src/features/lesson/model";

async function main() {
  const root = "public/strokes/2.0.1";
  mkdirSync(root, { recursive: true });
  const checksum = digest(readFileSync("content/lessons.json"));
  const levels: Record<string, string> = manifest.verifiedHeadwords;
  const chars = [
    ...new Set(
      lessons.flatMap((l) => l.words.flatMap((w) => [...w.simplified])),
    ),
  ];
  const data = chars.map((hanzi) => {
    const file = "node_modules/hanzi-writer-data/" + hanzi + ".json";
    const ref = existsSync(file) ? "/strokes/2.0.1/" + hanzi + ".json" : null;
    if (ref) copyFileSync(file, "public" + ref);
    return {
      id: hanzi,
      hanzi,
      radical: (radicals as Record<string, string>)[hanzi],
      strokeDataRef: ref,
      strokeCount: ref
        ? JSON.parse(readFileSync(file, "utf8")).strokes.length
        : null,
    };
  });
  await db.$transaction(
    async (tx) => {
      await lock(tx, "seed");
      const source = await tx.contentSource.upsert({
        where: { checksum },
        create: {
          url: "/sources",
          license: "KineHSK · nội dung tự biên soạn",
          revision: "2026.12.2",
          checksum,
          attribution:
            "KineHSK · biên soạn với AI, đối chiếu CC-CEDICT và HSK 3.0",
          reviewer: "Codex · đối chiếu kỹ thuật, chưa có thẩm định độc lập",
        },
        update: {},
      });
      await tx.character.createMany({ data, skipDuplicates: true });
      for (const [pos, l] of lessons.entries()) {
        if (await tx.lesson.findUnique({ where: { slug: l.slug } })) continue;
        const level =
          l.track === "hsk"
            ? l.words.some((w) => levels[w.simplified] === "7–9")
              ? "7–9"
              : String(
                  Math.max(
                    ...l.words.map((w) => Number(levels[w.simplified] || 0)),
                  ),
                )
            : "";
        const courseId = l.track + level;
        await tx.course.upsert({
          where: { id: courseId },
          update: {},
          create: {
            id: courseId,
            slug: courseId,
            title:
              tracks[l.track as keyof typeof tracks] +
              (level ? " " + level : ""),
            track: l.track,
            standardVersion: level ? manifest.standardVersion : "KineHSK 1",
            level,
            status: "PUBLISHED",
          },
        });
        const unitId = "u-" + l.slug;
        await tx.unit.create({
          data: {
            id: unitId,
            courseId,
            position: pos + 1,
            title: l.title,
            status: "PUBLISHED",
          },
        });
        await tx.lesson.create({
          data: {
            id: l.slug,
            slug: l.slug,
            title: l.title,
            unitId,
            position: 1,
          },
        });
        const ids: string[] = [];
        for (const [i, w] of l.words.entries()) {
          const { simplified, traditional, ...sense } = w;
          const word = await tx.word.upsert({
            where: { simplified_traditional: { simplified, traditional } },
            create: {
              simplified,
              traditional,
              normalizedSearch: simplified + traditional,
              characters: {
                create: [...simplified].map((characterId, position) => ({
                  characterId,
                  position,
                })),
              },
            },
            update: {},
          });
          const record = await tx.wordSense.create({
            data: {
              ...sense,
              wordId: word.id,
              normalizedPinyin: searchable(sense.pinyin),
              normalizedVi: vietnamese(sense.meaningVi),
              tag: l.track,
              sourceId: source.id,
              level: levels[simplified],
              reviewStatus: "PUBLISHED",
              examples: {
                create: l.examples.filter((e) => e.text.includes(simplified)),
              },
            },
          });
          ids[i] = record.id;
        }
        const version = await tx.lessonVersion.create({
          data: {
            lessonId: l.slug,
            title: l.title,
            objectives: l.objective,
            version: 1,
            sourceId: source.id,
            publishedAt: new Date(),
            words: {
              create: ids.map((senseId, position) => ({ senseId, position })),
            },
            steps: {
              create: [
                {
                  kind: "grammar-dialogue",
                  position: 0,
                  payloadJson: json(lessonBody.parse(l)),
                },
                ...ids.map((senseId, i) => ({
                  kind: "word",
                  position: i + 1,
                  payloadJson: { senseId },
                })),
              ],
            },
            exercises: { create: questions(l, ids) },
          },
        });
        await tx.lesson.update({
          where: { id: l.slug },
          data: { status: "PUBLISHED", currentVersionId: version.id },
        });
      }
      // Seed supplements are additive. Keep published lesson versions and user data intact.
      const owned = {
        source: { url: "/sources", revision: { startsWith: "2026.12." } },
      };
      for (const level of manifest.levels) {
        const terms = Object.keys(levels).filter((t) => levels[t] === level);
        await tx.wordSense.updateMany({
          where: { ...owned, level: null, word: { simplified: { in: terms } } },
          data: { level },
        });
      }
      const vocabulary = await tx.wordSense.findMany({
        where: { ...owned, reviewStatus: "PUBLISHED" },
        select: { id: true, word: { select: { simplified: true } } },
      });
      const byTerm = new Map(vocabulary.map((s) => [s.word.simplified, s.id]));
      const supplemental = usage.flatMap(({ terms, ...phrase }) =>
        terms.flatMap((term) => {
          const senseId = byTerm.get(term);
          return senseId ? [{ ...phrase, senseId }] : [];
        }),
      );
      await tx.example.createMany({ data: supplemental, skipDuplicates: true });
      const usageHash = digest(readFileSync("content/usage.json"));
      await tx.contentSource.upsert({
        where: { checksum: usageHash },
        update: {},
        create: {
          url: "/sources",
          license: "KineHSK · nội dung tự biên soạn",
          revision: "2026.12.3",
          checksum: usageHash,
          attribution: "KineHSK · câu ví dụ bổ sung từ vựng",
          reviewer: "Codex · kiểm tra liên kết, chưa có thẩm định độc lập",
        },
      });
      for (const [id, title, slugs, positions] of [
        [
          "placement",
          "Xác định điểm bắt đầu",
          ["thanh-dieu", "chao-hoi", "gia-dinh"],
          [2, 11, 0, 3],
        ],
        [
          "basic",
          "Giao tiếp cơ bản",
          ["cam-on", "gia-dinh", "an-uong", "mua-sam"],
          [1, 2, 3, 9, 11],
        ],
        [
          "work",
          "Trao đổi trong ca làm",
          ["f01", "f03", "f04", "f05", "f07"],
          [0, 1, 7, 9],
        ],
      ] as const) {
        if (await tx.exam.findUnique({ where: { id } })) continue;
        const qs = await tx.exercise.findMany({
          where: {
            lesson: { lessonId: { in: [...slugs] }, version: 1 },
            position: { in: [...positions] },
          },
          orderBy: [{ position: "asc" }, { id: "asc" }],
        });
        await tx.exam.create({
          data: {
            id,
            title,
            durationSeconds: 900,
            level: id === "basic" ? "1" : "",
            standardVersion:
              id === "basic" ? manifest.standardVersion : "KineHSK 1",
            status: "PUBLISHED",
            items: {
              create: qs.map((q, position) => ({ exerciseId: q.id, position })),
            },
          },
        });
      }
    },
    { timeout: 90000 },
  );
  console.log(
    "Học liệu trong DB",
    await db.lesson.count(),
    "bài",
    await db.wordSense.count(),
    "nghĩa",
    await db.character.count(),
    "chữ",
    await db.exercise.count(),
    "câu hỏi",
  );
}
main().finally(() => db.$disconnect());
