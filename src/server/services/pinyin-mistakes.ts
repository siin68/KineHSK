import { convert } from "pinyin-pro";
import { db, type Tx } from "@/server/repositories/db";
import { judge, type Reading, type Result } from "@/features/pinyin/rules";

export const wordSelect = {
  id: true,
  meaningVi: true,
  pinyin: true,
  pinyinNumbered: true,
  word: { select: { simplified: true } },
} as const;

export function isolatedCard(w: { id: string; hanzi: string; pinyin: string }) {
  return {
    id: w.id,
    characterOnly: true,
    word: { simplified: w.hanzi },
    meaningVi: w.hanzi,
    pinyin: w.pinyin,
    pinyinNumbered: convert(w.pinyin, { format: "symbolToNum" }).replaceAll(
      "0",
      "5",
    ),
  };
}

// Runs inside the locked round transaction after request/version/deadline checks.
export async function recordTyping(
  tx: Tx,
  userId: string,
  card: Reading & { id: string; characterOnly?: boolean },
  status: Result,
  guess: string | null,
): Promise<"cleared" | "still-tone" | undefined> {
  const key = { userId, cardId: card.id };
  const where = { userId_cardId: key };
  if (status === "correct") {
    const prior = await tx.pinyinMistake.findUnique({
      where,
      select: { resolvedAt: true, needsTone: true },
    });
    if (!prior || prior.resolvedAt) return;
    if (prior.needsTone && judge(guess, card, true) !== "correct")
      return "still-tone";
    await tx.pinyinMistake.update({
      where,
      data: { needsTone: false, resolvedAt: new Date() },
    });
    return "cleared";
  }
  const field =
    status === "tone" ? "toneErrors" : status === "skip" ? "skips" : "wrong";
  await tx.pinyinMistake.upsert({
    where,
    create: {
      ...key,
      characterOnly: !!card.characterOnly,
      [field]: 1,
      needsTone: status === "tone",
    },
    update: {
      [field]: { increment: 1 },
      resolvedAt: null,
      lastMissAt: new Date(),
      ...(status === "tone" ? { needsTone: true } : {}),
    },
  });
}

export async function typingList(
  userId: string,
  tx: Tx = db,
  subset?: { ids: string[]; replay: boolean },
) {
  const rows = await tx.pinyinMistake.findMany({
    where: {
      userId,
      cardId: subset ? { in: subset.ids } : undefined,
      resolvedAt: subset?.replay ? undefined : null,
    },
    select: {
      cardId: true,
      characterOnly: true,
      wrong: true,
      toneErrors: true,
      skips: true,
      needsTone: true,
    },
    orderBy: [{ lastMissAt: "desc" }, { cardId: "asc" }],
  });
  const senses = rows.filter((r) => !r.characterOnly).map((r) => r.cardId);
  const characters = rows.filter((r) => r.characterOnly).map((r) => r.cardId);
  const words = senses.length
    ? await tx.wordSense.findMany({
        where: { id: { in: senses }, reviewStatus: "PUBLISHED" },
        select: wordSelect,
      })
    : [];
  const single = characters.length
    ? await tx.pronunciationItem.findMany({
        where: { userId, id: { in: characters }, senseId: null },
        select: { id: true, hanzi: true, pinyin: true },
      })
    : [];
  const byId = new Map(
    [...words, ...single.map(isolatedCard)].map((c) => [c.id, c]),
  );
  return rows
    .flatMap(({ cardId, ...row }) => {
      const card = byId.get(cardId);
      if (!card) return [];
      return [{ ...row, card, misses: row.wrong + row.toneErrors + row.skips }];
    })
    .sort((a, b) => b.misses - a.misses);
}
