CREATE TABLE "PinyinMistake" (
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "cardId" TEXT NOT NULL,
    "characterOnly" BOOLEAN NOT NULL DEFAULT false,
    "wrong" INTEGER NOT NULL DEFAULT 0,
    "skips" INTEGER NOT NULL DEFAULT 0,
    "toneErrors" INTEGER NOT NULL DEFAULT 0,
    "needsTone" BOOLEAN NOT NULL DEFAULT false,
    "lastMissAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    PRIMARY KEY ("userId", "cardId")
);
CREATE INDEX "PinyinMistake_userId_resolvedAt_lastMissAt_idx"
  ON "PinyinMistake"("userId", "resolvedAt", "lastMissAt");

-- Existing rounds retain ordered, judged turns. Unseen cards have no turn.
-- A historical correct answer only proves tone accuracy in numbered mode.
WITH played AS (
  SELECT r."userId", r."startedAt" AS at_time, r."tones",
         r.deck -> (t.ordinality::int - 1) AS entry, t.value ->> 'status' AS outcome
  FROM "PinyinRound" r
  CROSS JOIN LATERAL jsonb_array_elements(r.turns) WITH ORDINALITY AS t(value, ordinality)
), stats AS (
  SELECT "userId", entry ->> 'id' AS card,
         bool_or(coalesce((entry ->> 'characterOnly')::boolean, false)) AS single_char,
         count(*) FILTER (WHERE outcome = 'wrong') AS wrong,
         count(*) FILTER (WHERE outcome = 'skip') AS skipped,
         count(*) FILTER (WHERE outcome = 'tone') AS tone_errors,
         max(at_time) FILTER (WHERE outcome IN ('wrong','skip','tone')) AS last_miss,
         max(at_time) FILTER (WHERE outcome = 'correct') AS last_hit,
         max(at_time) FILTER (WHERE outcome = 'tone') AS last_tone,
         max(at_time) FILTER (WHERE outcome = 'correct' AND "tones") AS verified
    FROM played
    WHERE entry ->> 'id' IS NOT NULL
    GROUP BY "userId", entry ->> 'id'
), reviewed AS (
    SELECT *, last_tone IS NOT NULL AND (verified IS NULL OR last_tone > verified) AS needs_tone
    FROM stats WHERE last_miss IS NOT NULL
)
INSERT INTO "PinyinMistake" ("userId","cardId","characterOnly","wrong","skips","toneErrors","needsTone","lastMissAt","resolvedAt")
SELECT "userId",card,single_char,wrong,skipped,tone_errors,needs_tone,last_miss,
       CASE WHEN last_hit > last_miss AND NOT needs_tone THEN last_hit END
FROM reviewed;
