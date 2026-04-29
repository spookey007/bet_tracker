import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { BetRow } from "@/types/bet";
import { BET_CHANNEL_LABELS, BET_ENTRY_STYLE_LABELS } from "@/types/bet";

type DocWithAutoTable = jsPDF & { lastAutoTable?: { finalY: number } };

export function downloadBetsReportPdf(opts: {
  fileName: string;
  title: string;
  subtitle?: string;
  summaryRows: [string, string][];
  bets: BetRow[];
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.setFontSize(14);
  doc.text(opts.title, 40, 36);
  let y = 48;
  if (opts.subtitle) {
    doc.setFontSize(10);
    doc.text(opts.subtitle, 40, y);
    y += 18;
  } else {
    y += 12;
  }

  if (opts.summaryRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["Metric", "Value"]],
      body: opts.summaryRows,
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: [109, 40, 217] },
    });
    y = (doc as DocWithAutoTable).lastAutoTable?.finalY ? (doc as DocWithAutoTable).lastAutoTable!.finalY + 16 : y + 80;
  }

  const body = opts.bets.map((b) => [
    new Date(b.placedAt).toLocaleString(),
    b.description.length > 42 ? `${b.description.slice(0, 40)}…` : b.description,
    BET_ENTRY_STYLE_LABELS[b.entryStyle] ?? b.entryStyle,
    (b.casino?.name ?? "").slice(0, 18),
    (b.bettor?.label ?? "—").slice(0, 12),
    `$${b.amountStaked}`,
    b.odds,
    b.result,
    b.payout != null ? `$${b.payout}` : "—",
    b.profitLoss != null ? `$${b.profitLoss}` : "—",
    b.commissionAmount != null ? `$${b.commissionAmount}` : "—",
    (BET_CHANNEL_LABELS[b.placedVia] ?? b.placedVia).slice(0, 10),
  ]);

  autoTable(doc, {
    startY: y,
    head: [["When", "Bet", "Type", "Book", "By", "Stake", "Odds", "Res", "Payout", "P/L", "Comm", "Ch."]],
    body,
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [109, 40, 217] },
  });

  doc.save(opts.fileName);
}
