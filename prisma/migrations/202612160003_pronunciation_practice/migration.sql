CREATE TABLE "PronunciationItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "senseId" TEXT REFERENCES "WordSense"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "hanzi" TEXT NOT NULL,
  "pinyin" TEXT NOT NULL,
  "sentence" TEXT,
  "sentencePinyin" TEXT,
  "translationVi" TEXT,
  "misses" INTEGER NOT NULL,
  "soundMisses" INTEGER NOT NULL,
  "toneMisses" INTEGER NOT NULL,
  "toneSlots" INTEGER[] NOT NULL,
  "streak" INTEGER NOT NULL DEFAULT 0,
  "lastMissAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "PronunciationItem_userId_hanzi_pinyin_key" ON "PronunciationItem"("userId", "hanzi", "pinyin");
CREATE INDEX "PronunciationItem_userId_streak_misses_idx" ON "PronunciationItem"("userId", "streak", "misses");
