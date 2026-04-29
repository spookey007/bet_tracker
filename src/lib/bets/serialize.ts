import type { Bet, Bettor, BettingApp, Casino } from "@/generated/prisma/client";
import { decToString } from "@/lib/decimal-json";

export function serializeCasino(c: Casino & { balance?: string }) {
  return {
    id: c.id,
    name: c.name,
    websiteUrl: c.websiteUrl ?? null,
    notes: c.notes ?? null,
    ...(c.balance != null ? { balance: c.balance } : {}),
  };
}

export function serializeBettor(b: Bettor) {
  return { id: b.id, label: b.label };
}

export function serializeBettingApp(a: BettingApp) {
  return { id: a.id, name: a.name };
}

export function serializeBet(b: Bet & { casino?: Casino; bettor?: Bettor | null; bettingApp?: BettingApp | null }) {
  return {
    id: b.id,
    casinoId: b.casinoId,
    bettorId: b.bettorId,
    bettingAppId: b.bettingAppId,
    sport: b.sport,
    entryStyle: b.entryStyle,
    description: b.description,
    odds: b.odds,
    amountStaked: decToString(b.amountStaked) ?? "0.00",
    payout: decToString(b.payout),
    profitLoss: decToString(b.profitLoss),
    commissionAmount: decToString(b.commissionAmount),
    result: b.result,
    placedVia: b.placedVia,
    notes: b.notes,
    placedAt: b.placedAt.toISOString(),
    reconciled: b.reconciled,
    reconciledAt: b.reconciledAt?.toISOString() ?? null,
    createdAt: b.createdAt.toISOString(),
    ...(b.casino ? { casino: { id: b.casino.id, name: b.casino.name, websiteUrl: b.casino.websiteUrl, notes: b.casino.notes } } : {}),
    ...(b.bettor ? { bettor: { id: b.bettor.id, label: b.bettor.label } } : {}),
    bettingApp: b.bettingApp ? serializeBettingApp(b.bettingApp) : null,
  };
}
