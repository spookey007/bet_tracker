import { prisma } from "@/lib/prisma";

const DEFAULT_CASINOS = ["DraftKings", "FanDuel", "BetMGM", "Caesars", "Other"] as const;
const DEFAULT_BETTORS = ["JRA", "GSS"] as const;
const DEFAULT_BETTING_APPS = ["DraftKings app", "FanDuel app", "BetMGM app", "Sportsbook website", "Retail / window"] as const;

/** Idempotent seed for spreadsheet-style dropdowns. */
export async function ensureDefaultCatalog(userId: string) {
  const [casinoCount, bettorCount, appCount] = await Promise.all([
    prisma.casino.count({ where: { userId } }),
    prisma.bettor.count({ where: { userId } }),
    prisma.bettingApp.count({ where: { userId } }),
  ]);

  if (casinoCount === 0) {
    await prisma.casino.createMany({
      data: DEFAULT_CASINOS.map((name) => ({ userId, name })),
      skipDuplicates: true,
    });
  }

  if (bettorCount === 0) {
    await prisma.bettor.createMany({
      data: DEFAULT_BETTORS.map((label) => ({ userId, label })),
      skipDuplicates: true,
    });
  }

  if (appCount === 0) {
    await prisma.bettingApp.createMany({
      data: DEFAULT_BETTING_APPS.map((name) => ({ userId, name })),
      skipDuplicates: true,
    });
  }
}
