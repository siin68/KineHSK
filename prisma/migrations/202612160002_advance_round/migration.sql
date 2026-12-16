CREATE TABLE "AdvanceRound" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "requestId" TEXT NOT NULL,
  "stage" TEXT NOT NULL,
  "revision" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "target" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "deck" JSONB NOT NULL,
  "turns" JSONB NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "AdvanceRound_userId_requestId_key" ON "AdvanceRound"("userId","requestId");
CREATE INDEX "AdvanceRound_userId_stage_startedAt_idx" ON "AdvanceRound"("userId","stage","startedAt");
