-- CreateEnum
CREATE TYPE "Sport" AS ENUM ('FOOTBALL', 'BASKETBALL', 'BASEBALL', 'OTHER');

-- CreateEnum
CREATE TYPE "BetResult" AS ENUM ('PENDING', 'WIN', 'LOSS');

-- CreateEnum
CREATE TYPE "WalletLineType" AS ENUM ('BET_STAKE', 'BET_SETTLEMENT', 'DEPOSIT', 'ADJUSTMENT');

-- CreateTable
CREATE TABLE "Casino" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Casino_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bettor" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bettor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "casinoId" TEXT NOT NULL,
    "bettorId" TEXT NOT NULL,
    "sport" "Sport" NOT NULL DEFAULT 'OTHER',
    "description" TEXT NOT NULL,
    "odds" TEXT NOT NULL,
    "amountStaked" DECIMAL(12,2) NOT NULL,
    "profitLoss" DECIMAL(12,2),
    "result" "BetResult" NOT NULL DEFAULT 'PENDING',
    "placedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WalletLedgerLine" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "casinoId" TEXT NOT NULL,
    "type" "WalletLineType" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "note" TEXT,
    "betId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WalletLedgerLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prediction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "speaker" TEXT NOT NULL,
    "statement" TEXT NOT NULL,
    "resolveBy" TIMESTAMP(3) NOT NULL,
    "location" TEXT,
    "participantsNote" TEXT,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "outcomeNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prediction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Casino_userId_idx" ON "Casino"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Casino_userId_name_key" ON "Casino"("userId", "name");

-- CreateIndex
CREATE INDEX "Bettor_userId_idx" ON "Bettor"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Bettor_userId_label_key" ON "Bettor"("userId", "label");

-- CreateIndex
CREATE INDEX "Bet_userId_placedAt_idx" ON "Bet"("userId", "placedAt");

-- CreateIndex
CREATE INDEX "Bet_userId_result_idx" ON "Bet"("userId", "result");

-- CreateIndex
CREATE INDEX "Bet_userId_sport_idx" ON "Bet"("userId", "sport");

-- CreateIndex
CREATE INDEX "Bet_userId_reconciled_idx" ON "Bet"("userId", "reconciled");

-- CreateIndex
CREATE INDEX "Bet_casinoId_idx" ON "Bet"("casinoId");

-- CreateIndex
CREATE INDEX "WalletLedgerLine_userId_casinoId_createdAt_idx" ON "WalletLedgerLine"("userId", "casinoId", "createdAt");

-- CreateIndex
CREATE INDEX "WalletLedgerLine_betId_idx" ON "WalletLedgerLine"("betId");

-- CreateIndex
CREATE INDEX "Prediction_userId_resolveBy_idx" ON "Prediction"("userId", "resolveBy");

-- CreateIndex
CREATE INDEX "Prediction_userId_resolved_idx" ON "Prediction"("userId", "resolved");

-- AddForeignKey
ALTER TABLE "Casino" ADD CONSTRAINT "Casino_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bettor" ADD CONSTRAINT "Bettor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bet" ADD CONSTRAINT "Bet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bet" ADD CONSTRAINT "Bet_casinoId_fkey" FOREIGN KEY ("casinoId") REFERENCES "Casino"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bet" ADD CONSTRAINT "Bet_bettorId_fkey" FOREIGN KEY ("bettorId") REFERENCES "Bettor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalletLedgerLine" ADD CONSTRAINT "WalletLedgerLine_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalletLedgerLine" ADD CONSTRAINT "WalletLedgerLine_casinoId_fkey" FOREIGN KEY ("casinoId") REFERENCES "Casino"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prediction" ADD CONSTRAINT "Prediction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
