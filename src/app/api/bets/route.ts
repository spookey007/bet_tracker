import { Prisma } from "@/generated/prisma/client";
import { BetResult, BetChannel, WalletLineType, BetEntryStyle } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureDefaultCatalog } from "@/lib/bets/ensure-catalog";
import { placedAtRangeFilter } from "@/lib/bets/placed-at-range";
import { serializeBet } from "@/lib/bets/serialize";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { createBetSchema } from "@/lib/validation/bet-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  await ensureDefaultCatalog(user.id);

  const sp = req.nextUrl.searchParams;
  const sport = sp.get("sport");
  const result = sp.get("result") as BetResult | null;
  const reconciled = sp.get("reconciled");
  const casinoId = sp.get("casinoId");
  const bettingAppId = sp.get("bettingAppId");
  const placedVia = sp.get("placedVia");
  const group = sp.get("group"); // open | settled

  const where: Prisma.BetWhereInput = { userId: user.id };
  if (sport && ["FOOTBALL", "BASKETBALL", "BASEBALL", "OTHER"].includes(sport)) {
    where.sport = sport as Prisma.BetWhereInput["sport"];
  }
  if (result && ["PENDING", "WIN", "LOSS"].includes(result)) {
    where.result = result;
  } else if (group === "open") {
    where.result = BetResult.PENDING;
  } else if (group === "settled") {
    where.result = { in: [BetResult.WIN, BetResult.LOSS] };
  }
  if (reconciled === "true") where.reconciled = true;
  if (reconciled === "false") where.reconciled = false;
  if (casinoId) where.casinoId = casinoId;
  if (bettingAppId) where.bettingAppId = bettingAppId;
  if (placedVia && ["APP", "WEBSITE", "PHONE_CALL", "RETAIL", "OTHER"].includes(placedVia)) {
    where.placedVia = placedVia as BetChannel;
  }

  const placedAt = placedAtRangeFilter(sp.get("from"), sp.get("to"));
  if (placedAt) where.placedAt = placedAt;

  const takeRaw = sp.get("take");
  let take = 500;
  if (takeRaw) {
    const n = Number.parseInt(takeRaw, 10);
    if (!Number.isNaN(n)) take = Math.min(5000, Math.max(1, n));
  }

  const bets = await prisma.bet.findMany({
    where,
    include: { casino: true, bettor: true, bettingApp: true },
    orderBy: { placedAt: "desc" },
    take,
  });

  return successJson({ bets: bets.map(serializeBet) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  const body = await readJsonBody(req);
  const parsed = createBetSchema.safeParse(body);
  if (!parsed.success) {
    return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
  }

  const data = parsed.data;
  if (data.result !== BetResult.PENDING && data.profitLoss === undefined) {
    return failureJson(
      ErrorCode.VALIDATION_ERROR,
      "profitLoss is required when result is WIN or LOSS.",
      { profitLoss: ["Required for settled bets"] },
    );
  }

  const casino = await prisma.casino.findFirst({ where: { id: data.casinoId, userId: user.id } });
  if (!casino) return failureJson(ErrorCode.CASINO_NOT_FOUND, "Sportsbook not found.");

  let bettorId: string | null = null;
  if (data.bettorId) {
    const bettor = await prisma.bettor.findFirst({ where: { id: data.bettorId, userId: user.id } });
    if (!bettor) return failureJson(ErrorCode.BETTOR_NOT_FOUND, "Bettor not found.");
    bettorId = bettor.id;
  }

  let bettingAppId: string | null = null;
  if (data.bettingAppId) {
    const app = await prisma.bettingApp.findFirst({
      where: { id: data.bettingAppId, userId: user.id },
    });
    if (!app) return failureJson(ErrorCode.BETTING_APP_NOT_FOUND, "Betting app not found.");
    bettingAppId = app.id;
  }

  const stake = new Prisma.Decimal(String(data.amountStaked));

  try {
    const bet = await prisma.$transaction(async (tx) => {
      const b = await tx.bet.create({
        data: {
          userId: user.id,
          casinoId: casino.id,
          bettorId,
          bettingAppId,
          sport: data.sport,
          entryStyle: data.entryStyle as BetEntryStyle,
          description: data.description,
          odds: data.odds,
          amountStaked: stake,
          payout: data.payout != null ? new Prisma.Decimal(String(data.payout)) : null,
          result: data.result,
          profitLoss:
            data.result === BetResult.PENDING
              ? null
              : new Prisma.Decimal(String(data.profitLoss ?? 0)),
          commissionAmount:
            data.commissionAmount != null ? new Prisma.Decimal(String(data.commissionAmount)) : null,
          placedAt: data.placedAt ?? new Date(),
          placedVia: data.placedVia as BetChannel,
          notes: data.notes ?? null,
        },
      });

      await tx.walletLedgerLine.create({
        data: {
          userId: user.id,
          casinoId: casino.id,
          type: WalletLineType.BET_STAKE,
          amount: stake.mul(new Prisma.Decimal(-1)),
          note: `Stake — ${data.description.slice(0, 80)}`,
          betId: b.id,
        },
      });

      if (data.result !== BetResult.PENDING) {
        await tx.walletLedgerLine.create({
          data: {
            userId: user.id,
            casinoId: casino.id,
            type: WalletLineType.BET_SETTLEMENT,
            amount: new Prisma.Decimal(String(data.profitLoss)),
            note: `Settlement (${data.result})`,
            betId: b.id,
          },
        });
      }

      return tx.bet.findUniqueOrThrow({
        where: { id: b.id },
        include: { casino: true, bettor: true, bettingApp: true },
      });
    });

    return successJson({ bet: serializeBet(bet) });
  } catch (e) {
    console.error(e);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
