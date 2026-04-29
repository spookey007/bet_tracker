import { Prisma } from "@/generated/prisma/client";
import { BetResult } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureDefaultCatalog } from "@/lib/bets/ensure-catalog";
import { placedAtRangeFilter } from "@/lib/bets/placed-at-range";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  await ensureDefaultCatalog(user.id);

  const fromQ = req.nextUrl.searchParams.get("from")?.trim() || null;
  const toQ = req.nextUrl.searchParams.get("to")?.trim() || null;
  const placedAt = placedAtRangeFilter(fromQ, toQ);
  const wantsPeriod = Boolean(fromQ || toQ);

  const [pendingAgg, unreconciledAgg, reconciledAgg, balanceGroups, pendingStake] = await Promise.all([
    prisma.bet.count({ where: { userId: user.id, result: BetResult.PENDING } }),
    prisma.bet.aggregate({
      where: { userId: user.id, result: { not: BetResult.PENDING }, reconciled: false },
      _sum: { profitLoss: true },
    }),
    prisma.bet.aggregate({
      where: { userId: user.id, result: { not: BetResult.PENDING }, reconciled: true },
      _sum: { profitLoss: true },
    }),
    prisma.walletLedgerLine.groupBy({
      by: ["casinoId"],
      where: { userId: user.id },
      _sum: { amount: true },
    }),
    prisma.bet.aggregate({
      where: { userId: user.id, result: BetResult.PENDING },
      _sum: { amountStaked: true },
    }),
  ]);

  let period:
    | {
        from: string | null;
        to: string | null;
        betCount: number;
        stakeTotal: string;
        settledProfitLoss: string;
        commissionTotal: string;
        payoutTotal: string;
        pendingCount: number;
        winCount: number;
        lossCount: number;
      }
    | { invalidDateRange: true }
    | null = null;

  if (wantsPeriod) {
    if (!placedAt) {
      period = { invalidDateRange: true };
    } else {
      const w = { userId: user.id, placedAt };
      const [betCount, grouped, sums, settledPl] = await Promise.all([
        prisma.bet.count({ where: w }),
        prisma.bet.groupBy({
          by: ["result"],
          where: w,
          _count: { _all: true },
        }),
        prisma.bet.aggregate({
          where: w,
          _sum: { amountStaked: true, commissionAmount: true, payout: true },
        }),
        prisma.bet.aggregate({
          where: { ...w, result: { not: BetResult.PENDING } },
          _sum: { profitLoss: true },
        }),
      ]);
      const countFor = (r: BetResult) => grouped.find((g) => g.result === r)?._count._all ?? 0;
      period = {
        from: fromQ,
        to: toQ,
        betCount,
        stakeTotal: sums._sum.amountStaked?.toFixed(2) ?? "0.00",
        settledProfitLoss: settledPl._sum.profitLoss?.toFixed(2) ?? "0.00",
        commissionTotal: sums._sum.commissionAmount?.toFixed(2) ?? "0.00",
        payoutTotal: sums._sum.payout?.toFixed(2) ?? "0.00",
        pendingCount: countFor(BetResult.PENDING),
        winCount: countFor(BetResult.WIN),
        lossCount: countFor(BetResult.LOSS),
      };
    }
  }

  const casinos = await prisma.casino.findMany({
    where: { userId: user.id },
    select: { id: true, name: true },
  });
  const nameById = new Map(casinos.map((c) => [c.id, c.name]));

  return successJson({
    pendingBetCount: pendingAgg,
    pendingStakeTotal: pendingStake._sum.amountStaked?.toFixed(2) ?? "0.00",
    profitLossUnreconciled: unreconciledAgg._sum.profitLoss?.toFixed(2) ?? "0.00",
    profitLossReconciled: reconciledAgg._sum.profitLoss?.toFixed(2) ?? "0.00",
    commissionHintAt10Percent: (() => {
      const net = reconciledAgg._sum.profitLoss ?? new Prisma.Decimal(0);
      const positive = net.gt(0) ? net : new Prisma.Decimal(0);
      return positive.mul(0.1).toFixed(2);
    })(),
    balancesByCasino: balanceGroups.map((g) => ({
      casinoId: g.casinoId,
      name: nameById.get(g.casinoId) ?? "Unknown",
      balance: g._sum.amount?.toFixed(2) ?? "0.00",
    })),
    period,
  });
}
