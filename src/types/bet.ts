/** API shape for a bet row (matches `serializeBet`). */
export type BetRow = {
  id: string;
  casinoId: string;
  bettorId: string | null;
  bettingAppId: string | null;
  sport: string;
  entryStyle: string;
  description: string;
  odds: string;
  amountStaked: string;
  payout: string | null;
  profitLoss: string | null;
  commissionAmount: string | null;
  result: string;
  placedVia: string;
  notes: string | null;
  placedAt: string;
  reconciled: boolean;
  reconciledAt: string | null;
  createdAt: string;
  casino?: { id: string; name: string; websiteUrl?: string | null; notes?: string | null };
  bettor?: { id: string; label: string };
  bettingApp?: { id: string; name: string } | null;
};

export const BET_CHANNEL_LABELS: Record<string, string> = {
  APP: "App",
  WEBSITE: "Website",
  PHONE_CALL: "Phone",
  RETAIL: "Retail / window",
  OTHER: "—",
};

/** Spreadsheet “Type” column (App vs In-person). */
export const BET_ENTRY_STYLE_LABELS: Record<string, string> = {
  APP: "App",
  IN_PERSON: "In-person",
};
