import { Prisma } from "@/generated/prisma/client";
import { BetResult, BetChannel, WalletLineType, BetEntryStyle } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/session";
import { serializeBet } from "@/lib/bets/serialize";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { patchBetSchema } from "@/lib/validation/bet-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  const { id } = await ctx.params;
  const body = await readJsonBody(req);
  const parsed = patchBetSchema.safeParse(body);
  if (!parsed.success) {
    return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
  }

  const existing = await prisma.bet.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return failureJson(ErrorCode.BET_NOT_FOUND, "Bet not found.");

  const p = parsed.data;
  const nextResult = p.result ?? existing.result;
  const nextProfitLoss =
    p.profitLoss !== undefined && p.profitLoss !== null
      ? new Prisma.Decimal(String(p.profitLoss))
      : existing.profitLoss;
  const nextReconciled = p.reconciled ?? existing.reconciled;

  if (existing.result !== BetResult.PENDING && nextResult === BetResult.PENDING) {
    return failureJson(ErrorCode.VALIDATION_ERROR, "Cannot move a settled bet back to pending.", {
      result: ["Invalid transition"],
    });
  }

  if (nextResult !== BetResult.PENDING && nextProfitLoss == null) {
    return failureJson(ErrorCode.VALIDATION_ERROR, "profitLoss is required for WIN or LOSS.", {
      profitLoss: ["Required"],
    });
  }

  let nextBettingAppId: string | null | undefined = undefined;
  if (p.bettingAppId !== undefined) {
    if (p.bettingAppId === null || p.bettingAppId === "") {
      nextBettingAppId = null;
    } else {
      const app = await prisma.bettingApp.findFirst({
        where: { id: p.bettingAppId, userId: user.id },
      });
      if (!app) return failureJson(ErrorCode.BETTING_APP_NOT_FOUND, "Betting app not found.");
      nextBettingAppId = app.id;
    }
  }

  let nextBettorId: string | null | undefined = undefined;
  if (p.bettorId !== undefined) {
    if (p.bettorId === null || p.bettorId === "") {
      nextBettorId = null;
    } else {
      const bt = await prisma.bettor.findFirst({ where: { id: p.bettorId, userId: user.id } });
      if (!bt) return failureJson(ErrorCode.BETTOR_NOT_FOUND, "Bettor not found.");
      nextBettorId = bt.id;
    }
  }

  const settlementTouch = p.result !== undefined || (p.profitLoss !== undefined && p.profitLoss !== null);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (settlementTouch) {
        await tx.walletLedgerLine.deleteMany({
          where: { betId: id, type: WalletLineType.BET_SETTLEMENT },
        });

        if (nextResult !== BetResult.PENDING && nextProfitLoss != null) {
          await tx.walletLedgerLine.create({
            data: {
              userId: user.id,
              casinoId: existing.casinoId,
              type: WalletLineType.BET_SETTLEMENT,
              amount: nextProfitLoss,
              note: `Settlement (${nextResult})`,
              betId: id,
            },
          });
        }
      }

      const data: Prisma.BetUpdateInput = {};
      if (settlementTouch) {
        data.result = nextResult;
        data.profitLoss = nextResult === BetResult.PENDING ? null : nextProfitLoss;
      }
      if (p.reconciled !== undefined) {
        data.reconciled = nextReconciled;
        data.reconciledAt = nextReconciled ? new Date() : null;
      }
      if (p.placedVia !== undefined) data.placedVia = p.placedVia as BetChannel;
      if (p.entryStyle !== undefined) data.entryStyle = p.entryStyle as BetEntryStyle;
      if (p.payout !== undefined) {
        data.payout = p.payout === null ? null : new Prisma.Decimal(String(p.payout));
      }
      if (p.commissionAmount !== undefined) {
        data.commissionAmount = p.commissionAmount === null ? null : new Prisma.Decimal(String(p.commissionAmount));
      }
      if (p.notes !== undefined) data.notes = p.notes;
      if (nextBettingAppId !== undefined) {
        data.bettingApp = nextBettingAppId ? { connect: { id: nextBettingAppId } } : { disconnect: true };
      }
      if (nextBettorId !== undefined) {
        data.bettor = nextBettorId ? { connect: { id: nextBettorId } } : { disconnect: true };
      }

      return tx.bet.update({
        where: { id },
        data,
        include: { casino: true, bettor: true, bettingApp: true },
      });
    });

    return successJson({ bet: serializeBet(updated) });
  } catch (e) {
    console.error(e);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
