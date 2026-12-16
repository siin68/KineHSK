ALTER TABLE "UserSettings"
  ADD COLUMN "goals" TEXT[] NOT NULL DEFAULT ARRAY['Giao tiếp']::TEXT[];

UPDATE "UserSettings" SET "goals" = ARRAY["goal"]
WHERE "goal" IN ('Thi HSK', 'Đi làm', 'Nhà máy');
