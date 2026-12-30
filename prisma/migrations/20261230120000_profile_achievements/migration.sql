-- Conquistas: só acrescenta colunas, começando em zero. Nada existente muda.
-- Para desfazer (se precisar): ALTER TABLE "Profile" DROP COLUMN "correctVotes",
--   DROP COLUMN "lastChanceGuesses", DROP COLUMN "winStreak", DROP COLUMN "bestWinStreak";
ALTER TABLE "Profile"
  ADD COLUMN "correctVotes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastChanceGuesses" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "winStreak" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "bestWinStreak" INTEGER NOT NULL DEFAULT 0;
