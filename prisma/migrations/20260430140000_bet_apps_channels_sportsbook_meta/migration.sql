-- CreateEnum
CREATE TYPE "BetChannel" AS ENUM ('APP', 'WEBSITE', 'PHONE_CALL', 'RETAIL', 'OTHER');

-- AlterTable Casino (sportsbook metadata)
ALTER TABLE "Casino" ADD COLUMN "websiteUrl" TEXT;
ALTER TABLE "Casino" ADD COLUMN "notes" TEXT;

-- CreateTable BettingApp
CREATE TABLE "BettingApp" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BettingApp_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BettingApp_userId_name_key" ON "BettingApp"("userId", "name");
CREATE INDEX "BettingApp_userId_idx" ON "BettingApp"("userId");

ALTER TABLE "BettingApp" ADD CONSTRAINT "BettingApp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable Bet
ALTER TABLE "Bet" ADD COLUMN "bettingAppId" TEXT;
ALTER TABLE "Bet" ADD COLUMN "placedVia" "BetChannel" NOT NULL DEFAULT 'OTHER';
ALTER TABLE "Bet" ADD COLUMN "notes" TEXT;

CREATE INDEX "Bet_bettingAppId_idx" ON "Bet"("bettingAppId");

ALTER TABLE "Bet" ADD CONSTRAINT "Bet_bettingAppId_fkey" FOREIGN KEY ("bettingAppId") REFERENCES "BettingApp"("id") ON DELETE SET NULL ON UPDATE CASCADE;
