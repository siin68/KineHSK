import { db, lock, json, type Tx } from "@/server/repositories/db";
import { lessonBody, type Phrase } from "@/features/lesson/model";
import { targetReading } from "@/features/pronunciation/reading";
import { check, digest } from "./security";
import {
  progressSchema,
  assessWord,
  groupWords,
  requiredMatches,
  revision,
  type Source,
  type Change,
  type Receipt,
} from "@/features/pronunciation/progress";

const published = {
  status: "PUBLISHED",
  unit: { status: "PUBLISHED", course: { status: "PUBLISHED" } },
} as const;
const wordFields = {
  id: true,
  pinyin: true,
  word: { select: { simplified: true } },
} as const;
const visible = {
  OR: [{ senseId: null }, { sense: { reviewStatus: "PUBLISHED" as const } }],
};
export async function pronunciationList(userId: string) {
  return db.pronunciationItem.findMany({
    where: { userId, ...visible },
    select: {
      id: true,
      hanzi: true,
      pinyin: true,
      misses: true,
      soundMisses: true,
      toneMisses: true,
      streak: true,
      lastMissAt: true,
      updatedAt: true,
      sentence: true,
      sentencePinyin: true,
      translationVi: true,
      sense: { select: { id: true, meaningVi: true } },
    },
    orderBy: [{ misses: "desc" }, { lastMissAt: "desc" }, { id: "asc" }],
  });
}
export function pronunciationCount(userId: string, tx: Tx = db) {
  return tx.pronunciationItem.count({
    where: { userId, streak: { lt: requiredMatches }, ...visible },
  });
}

async function resolveModel(
  tx: Tx,
  userId: string,
  source: Source,
  expected: string,
) {
  let target: Phrase | undefined;
  let single = false,
    preferred: string | null = null,
    focus: string | null = null;
  if (source.kind === "line") {
    const step = await tx.step.findFirst({
      where: {
        lessonVersionId: source.id,
        kind: "grammar-dialogue",
        version: { activeFor: published },
      },
      select: { payloadJson: true },
    });
    if (step)
      target = lessonBody.parse(step.payloadJson).examples[source.position];
  } else if (source.kind === "retry") {
    const item = await tx.pronunciationItem.findFirst({
      where: { id: source.id, userId, ...visible },
    });
    check(item, 404, "Không tìm thấy từ cần luyện.");
    preferred = item.senseId;
    focus = item.id;
    single = !source.sentence;
    if (single)
      target = { text: item.hanzi, pinyin: item.pinyin, translationVi: "" };
    else if (item.sentence && item.sentencePinyin)
      target = {
        text: item.sentence,
        pinyin: item.sentencePinyin,
        translationVi: item.translationVi ?? "",
      };
  } else {
    const sense = await tx.wordSense.findFirst({
      where: { id: source.id, reviewStatus: "PUBLISHED" },
      select: { ...wordFields, examples: true },
    });
    check(sense, 404, "Từ này không còn trong học liệu.");
    preferred = sense.id;
    single = source.kind === "word";
    target = single
      ? { text: sense.word.simplified, pinyin: sense.pinyin, translationVi: "" }
      : sense.examples.find((e) => revision(e) === expected);
  }
  check(
    target && revision(target) === expected,
    409,
    "Mẫu đọc đã thay đổi. Hãy mở lại bài.",
  );
  const units = targetReading(target);
  if (single) {
    const groups = [
      {
        hanzi: target.text,
        pinyin: target.pinyin,
        senseId: preferred,
        offset: 0,
        length: units.length,
      },
    ];
    return { target, units, groups, single, focus };
  }
  const chars = units.map((u) => u.han).join("");
  // Query only vocabulary present in the sentence, including published terms
  // from another lesson. Keep the most specific word for a multi-character error.
  const candidates = Array.from(
    new Set(
      units.flatMap((_, i) =>
        units.slice(i, i + 12).map((_, j) =>
          units
            .slice(i, i + j + 1)
            .map((u) => u.han)
            .join(""),
        ),
      ),
    ),
  );
  const senses = await tx.wordSense.findMany({
    where: {
      word: { simplified: { in: [...candidates, chars] } },
      reviewStatus: "PUBLISHED",
    },
    select: wordFields,
    orderBy: { id: "asc" },
  });
  const lexicon = senses
    .map((s) => ({
      id: s.id,
      hanzi: s.word.simplified,
      pinyin: s.pinyin,
      reading: targetReading({ text: s.word.simplified, pinyin: s.pinyin }),
    }))
    .sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred));
  const groups = groupWords(units, lexicon);
  return { target, units, groups, single, focus };
}

export async function pronunciationResult(
  userId: string,
  body: unknown,
): Promise<Receipt> {
  const input = progressSchema.parse(body);
  const requestId = "pronunciation-" + input.requestId;
  const fingerprint = digest(JSON.stringify(input));
  return db.$transaction(async (tx) => {
    await lock(tx, "pronunciation-" + userId);
    const old = await tx.activityEvent.findUnique({
      where: { userId_requestId: { userId, requestId } },
    });
    if (old) {
      const saved = old.detail as unknown as {
        fingerprint: string;
        receipt: Receipt;
      };
      check(
        saved.fingerprint === fingerprint,
        409,
        "Lượt chấm đã được lưu với kết quả khác.",
      );
      return saved.receipt;
    }
    const { target, units, groups, single, focus } = await resolveModel(
      tx,
      userId,
      input.source,
      input.revision,
    );
    check(
      input.results.length === units.length,
      400,
      "Số âm tiết không khớp với mẫu.",
    );
    const changes: Change[] = [];
    const existing = await tx.pronunciationItem.findMany({
      where: { userId, hanzi: { in: groups.map((g) => g.hanzi) } },
      select: {
        id: true,
        hanzi: true,
        pinyin: true,
        senseId: true,
        streak: true,
        toneSlots: true,
        misses: true,
        soundMisses: true,
        toneMisses: true,
      },
    });
    if (focus)
      check(
        existing.some(
          (w) =>
            w.id === focus &&
            groups.some((g) => g.hanzi === w.hanzi && g.pinyin === w.pinyin),
        ),
        409,
        "Câu mẫu đã thay đổi. Hãy chuyển sang đọc từ.",
      );
    const processed = new Set<string>();
    for (const part of groups) {
      const { hanzi, pinyin, senseId, length } = part;
      const key = { userId, hanzi, pinyin };
      const label = JSON.stringify(key);
      if (processed.has(label)) continue;
      processed.add(label);
      const prior = existing.find(
        (w) => w.hanzi === hanzi && w.pinyin === pinyin,
      );
      if (focus && prior?.id !== focus) continue;
      const slots =
        prior?.streak === requiredMatches ? [] : (prior?.toneSlots ?? []);
      const evaluations = groups
        .filter((g) => g.hanzi === hanzi && g.pinyin === pinyin)
        .map((g) =>
          assessWord(input.results.slice(g.offset, g.offset + length), slots),
        );
      const missed = evaluations.some((e) => e.miss);
      const correct = evaluations.every((e) => e.correct);
      if (!missed && (!prior || prior.streak === requiredMatches)) continue;
      if (!missed && !correct) {
        if (prior && focus)
          changes.push({
            hanzi,
            streak: prior.streak,
            misses: prior.misses,
            state: "unchanged",
          });
        continue;
      }
      const tones = evaluations.flatMap((e) => e.tones);
      const streak = missed ? 0 : (prior?.streak ?? 0) + 1;
      const data = {
        senseId: prior?.senseId ?? senseId,
        misses: (prior?.misses ?? 0) + Number(missed),
        soundMisses:
          (prior?.soundMisses ?? 0) + Number(evaluations.some((e) => e.sound)),
        toneMisses: (prior?.toneMisses ?? 0) + Number(tones.length > 0),
        toneSlots: [...new Set([...slots, ...tones])],
        streak,
        ...(missed ? { lastMissAt: new Date() } : {}),
        ...(missed && !single
          ? {
              sentence: target.text,
              sentencePinyin: target.pinyin,
              translationVi: target.translationVi,
            }
          : {}),
      };
      await tx.pronunciationItem.upsert({
        where: { userId_hanzi_pinyin: key },
        update: data,
        create: { ...key, ...data },
      });
      changes.push({
        hanzi,
        streak,
        misses: data.misses,
        state: missed
          ? "added"
          : streak === requiredMatches
            ? "cleared"
            : "improved",
      });
    }
    const receipt = { changes, pending: await pronunciationCount(userId, tx) };
    await tx.activityEvent.create({
      data: {
        userId,
        requestId,
        type: "pronunciation",
        subject: input.source.id,
        detail: json({ fingerprint, receipt }),
      },
    });
    return receipt;
  });
}
