-- CreateTable
CREATE TABLE "PinyinRound" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "seconds" INTEGER NOT NULL,
    "tones" BOOLEAN NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "deck" JSONB NOT NULL,
    "turns" JSONB NOT NULL,

    CONSTRAINT "PinyinRound_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PinyinRound_userId_startedAt_idx" ON "PinyinRound"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "PinyinRound_userId_seconds_tones_score_idx" ON "PinyinRound"("userId", "seconds", "tones", "score");

-- CreateIndex
CREATE UNIQUE INDEX "PinyinRound_userId_requestId_key" ON "PinyinRound"("userId", "requestId");

-- AddForeignKey
ALTER TABLE "PinyinRound" ADD CONSTRAINT "PinyinRound_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
