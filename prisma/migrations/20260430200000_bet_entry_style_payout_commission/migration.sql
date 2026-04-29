-- BetEntryStyle + optional payout/commission + nullable bettor (spreadsheet parity).

CREATE TYPE "BetEntryStyle" AS ENUM ('APP', 'IN_PERSON');

ALTER TABLE "Bet" ALTER COLUMN "bettorId" DROP NOT NULL;

ALTER TABLE "Bet" ADD COLUMN "entryStyle" "BetEntryStyle" NOT NULL DEFAULT 'IN_PERSON';
ALTER TABLE "Bet" ADD COLUMN "payout" DECIMAL(12,2);
ALTER TABLE "Bet" ADD COLUMN "commissionAmount" DECIMAL(12,2);
