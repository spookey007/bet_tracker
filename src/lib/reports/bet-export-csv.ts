import type { BetRow } from "@/types/bet";
import { BET_CHANNEL_LABELS, BET_ENTRY_STYLE_LABELS } from "@/types/bet";

function csvCell(s: string): string {
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function line(cells: string[]) {
  return cells.map(csvCell).join(",");
}

/** UTF-8 BOM so Excel opens UTF-8 CSV reliably on Windows. */
export function betsToCsv(bets: BetRow[]): string {
  const headers = [
    "Date",
    "Bet description",
    "Type",
    "Sportsbook",
    "Placed by",
    "Stake ($)",
    "Odds",
    "Result",
    "Payout ($)",
    "Profit ($)",
    "Comm. ($)",
    "Channel",
    "App",
    "Sport",
    "Notes",
    "Reconciled",
  ];
  const rows = bets.map((b) => [
    new Date(b.placedAt).toISOString(),
    b.description,
    BET_ENTRY_STYLE_LABELS[b.entryStyle] ?? b.entryStyle,
    b.casino?.name ?? "",
    b.bettor?.label ?? "",
    b.amountStaked,
    b.odds,
    b.result,
    b.payout ?? "",
    b.profitLoss ?? "",
    b.commissionAmount ?? "",
    BET_CHANNEL_LABELS[b.placedVia] ?? b.placedVia,
    b.bettingApp?.name ?? "",
    b.sport,
    b.notes ?? "",
    b.reconciled ? "Yes" : "No",
  ]);
  return `\ufeff${line(headers)}\n${rows.map((r) => line(r)).join("\n")}`;
}
