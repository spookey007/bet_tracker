"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, CircleDollarSign, FileDown, FileSpreadsheet, Percent, TrendingUp } from "lucide-react";
import type { ApiEnvelope } from "@/types/api";
import type { ErrorCode } from "@/lib/error-codes";
import { buttonPrimaryClass, buttonSecondaryClass, inputClass, labelClass } from "@/lib/form-styles";
import { Card, StatCard } from "@/components/ui/card";
import type { BetRow } from "@/types/bet";
import { betsToCsv } from "@/lib/reports/bet-export-csv";
import { downloadBetsReportPdf } from "@/lib/reports/bet-export-pdf";

function toYmd(d: Date) {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return { from: toYmd(from), to: toYmd(to) };
}

type PeriodOk = {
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
};

type Summary = {
  pendingBetCount: number;
  pendingStakeTotal: string;
  profitLossUnreconciled: string;
  profitLossReconciled: string;
  commissionHintAt10Percent: string;
  balancesByCasino: { casinoId: string; name: string; balance: string }[];
  period: PeriodOk | { invalidDateRange: true } | null;
};

function money(n: string) {
  const x = Number(n);
  if (Number.isNaN(x)) return n;
  const sign = x < 0 ? "-" : "";
  return `${sign}$${Math.abs(x).toFixed(2)}`;
}

function aggregateByCasino(bets: BetRow[]) {
  const m = new Map<string, { name: string; stake: number; pl: number; n: number }>();
  for (const b of bets) {
    const id = b.casinoId;
    const name = b.casino?.name ?? "—";
    const row = m.get(id) ?? { name, stake: 0, pl: 0, n: 0 };
    row.stake += Number(b.amountStaked);
    row.pl += Number(b.profitLoss ?? 0);
    row.n += 1;
    m.set(id, row);
  }
  return [...m.entries()]
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.pl - a.pl);
}

function aggregateByBettor(bets: BetRow[]) {
  const m = new Map<string, { id: string; label: string; stake: number; pl: number; n: number }>();
  for (const b of bets) {
    const key = b.bettorId ?? "__none__";
    const label = b.bettor?.label ?? "(none)";
    const row = m.get(key) ?? { id: key, label, stake: 0, pl: 0, n: 0 };
    row.stake += Number(b.amountStaked);
    row.pl += Number(b.profitLoss ?? 0);
    row.n += 1;
    m.set(key, row);
  }
  return [...m.values()].sort((a, b) => b.pl - a.pl);
}

const listEase = [0.16, 1, 0.3, 1] as const;

export default function ReportsPage() {
  const [{ from, to }, setRange] = useState(defaultRange);
  const [applied, setApplied] = useState(defaultRange);
  const [bets, setBets] = useState<BetRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [err, setErr] = useState<{ code?: ErrorCode; message: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (applied.from) p.set("from", applied.from);
    if (applied.to) p.set("to", applied.to);
    return p.toString();
  }, [applied]);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const betParams = new URLSearchParams(query);
      betParams.set("take", "5000");
      const sumUrl = query ? `/api/bets/summary?${query}` : "/api/bets/summary";
      const [rb, rs] = await Promise.all([
        fetch(`/api/bets?${betParams.toString()}`, { credentials: "include" }),
        fetch(sumUrl, { credentials: "include" }),
      ]);
      const [jb, js] = (await Promise.all([rb.json(), rs.json()])) as [
        ApiEnvelope<{ bets: BetRow[] }>,
        ApiEnvelope<Summary>,
      ];
      if (!jb.success) {
        setErr({ code: jb.error.code, message: jb.error.message });
        return;
      }
      if (!js.success) {
        setErr({ message: "Failed to load summary." });
        return;
      }
      setBets(jb.data.bets);
      setSummary(js.data);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const periodOk = summary?.period && !("invalidDateRange" in summary.period) ? summary.period : null;
  const periodInvalid = summary?.period && "invalidDateRange" in summary.period;

  const byCasino = useMemo(() => aggregateByCasino(bets), [bets]);
  const byBettor = useMemo(() => aggregateByBettor(bets), [bets]);

  const downloadCsv = () => {
    const csv = betsToCsv(bets);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bet-report-${applied.from || "start"}_${applied.to || "end"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPdf = () => {
    const subtitle =
      applied.from || applied.to
        ? `Range: ${applied.from || "…"} → ${applied.to || "…"} · ${bets.length} bet(s) in export`
        : `${bets.length} bet(s)`;
    const summaryRows: [string, string][] = [];
    if (periodOk) {
      summaryRows.push(["Bets in range", String(periodOk.betCount)]);
      summaryRows.push(["Total staked", money(periodOk.stakeTotal)]);
      summaryRows.push(["Settled P/L", money(periodOk.settledProfitLoss)]);
      summaryRows.push(["Payouts (sum)", money(periodOk.payoutTotal)]);
      summaryRows.push(["Commission (sum)", money(periodOk.commissionTotal)]);
      summaryRows.push(["Pending", String(periodOk.pendingCount)]);
      summaryRows.push(["Wins / Losses", `${periodOk.winCount} / ${periodOk.lossCount}`]);
    }
    downloadBetsReportPdf({
      fileName: `bet-report-${applied.from || "start"}-${applied.to || "end"}.pdf`,
      title: "Bet tracker report",
      subtitle,
      summaryRows,
      bets,
    });
  };

  return (
    <div className="space-y-8 sm:space-y-10">
      <motion.div
        initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.45, ease: listEase }}
      >
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">Reports</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
          Profit and loss for a date range, breakdowns by sportsbook and bettor, and CSV or PDF exports aligned with your
          tracker columns.
        </p>
      </motion.div>

      {err ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100">
          {err.code ? <span className="font-mono text-xs opacity-80">{err.code}: </span> : null}
          {err.message}
        </div>
      ) : null}

      <Card hover className="p-4 sm:p-5">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">Date range</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Uses each bet&apos;s placed date (local calendar day).</p>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <label className={labelClass}>
            From
            <input
              type="date"
              className={`${inputClass} mt-1.5`}
              value={from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            />
          </label>
          <label className={labelClass}>
            To
            <input
              type="date"
              className={`${inputClass} mt-1.5`}
              value={to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            />
          </label>
          <button
            type="button"
            className={buttonPrimaryClass}
            disabled={loading}
            onClick={() => {
              setApplied({ from, to });
            }}
          >
            Apply range
          </button>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <button type="button" className={buttonSecondaryClass} disabled={loading || bets.length === 0} onClick={downloadCsv}>
              <FileSpreadsheet className="mr-2 inline h-4 w-4" aria-hidden />
              CSV
            </button>
            <button type="button" className={buttonSecondaryClass} disabled={loading || bets.length === 0} onClick={downloadPdf}>
              <FileDown className="mr-2 inline h-4 w-4" aria-hidden />
              PDF
            </button>
          </div>
        </div>
      </Card>

      {periodInvalid ? (
        <p className="text-sm text-amber-800 dark:text-amber-200">Could not parse the date range. Use YYYY-MM-DD.</p>
      ) : null}

      {periodOk && !loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Bets in range"
            value={String(periodOk.betCount)}
            sub={`${periodOk.winCount}W / ${periodOk.lossCount}L / ${periodOk.pendingCount} open`}
            icon={BarChart3}
            iconClass="text-slate-600 dark:text-slate-400"
            index={0}
          />
          <StatCard
            label="Total staked"
            value={money(periodOk.stakeTotal)}
            icon={CircleDollarSign}
            iconClass="text-violet-600 dark:text-violet-400"
            index={1}
          />
          <StatCard
            label="Settled P/L"
            value={money(periodOk.settledProfitLoss)}
            icon={TrendingUp}
            iconClass="text-sky-600 dark:text-sky-400"
            index={2}
          />
          <StatCard
            label="Commission (tracked)"
            value={money(periodOk.commissionTotal)}
            sub="Sum of per-bet commission field"
            icon={Percent}
            iconClass="text-indigo-600 dark:text-indigo-400"
            index={3}
          />
        </div>
      ) : loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/80" />
          ))}
        </div>
      ) : null}

      {summary && !loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Card hover className="p-4 sm:p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Wallet (all time)</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {summary.balancesByCasino.map((c) => (
                <li key={c.casinoId} className="flex justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                  <span className="text-slate-800 dark:text-slate-200">{c.name}</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">{money(c.balance)}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card hover className="p-4 sm:p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Global tracker (all time)</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex justify-between">
                <span>Open bets</span>
                <span className="font-mono">{summary.pendingBetCount}</span>
              </li>
              <li className="flex justify-between">
                <span>Open stake</span>
                <span className="font-mono">{money(summary.pendingStakeTotal)}</span>
              </li>
              <li className="flex justify-between">
                <span>P/L reconciled</span>
                <span className="font-mono">{money(summary.profitLossReconciled)}</span>
              </li>
              <li className="flex justify-between">
                <span>10% commission hint</span>
                <span className="font-mono">{money(summary.commissionHintAt10Percent)}</span>
              </li>
            </ul>
          </Card>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card hover className="p-4 sm:p-5">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">By sportsbook</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Within the applied range ({bets.length} rows loaded).</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[280px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="pb-2 pr-2">Sportsbook</th>
                  <th className="pb-2 pr-2">Bets</th>
                  <th className="pb-2 pr-2">Staked</th>
                  <th className="pb-2">P/L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {byCasino.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-2 font-medium text-slate-900 dark:text-slate-100">{row.name}</td>
                    <td className="py-2 pr-2 font-mono text-slate-700 dark:text-slate-300">{row.n}</td>
                    <td className="py-2 pr-2 font-mono text-slate-700 dark:text-slate-300">${row.stake.toFixed(2)}</td>
                    <td className="py-2 font-mono text-slate-900 dark:text-slate-100">${row.pl.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card hover className="p-4 sm:p-5">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">By bettor</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Rows with no &quot;placed by&quot; roll into (none).</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[280px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="pb-2 pr-2">Bettor</th>
                  <th className="pb-2 pr-2">Bets</th>
                  <th className="pb-2 pr-2">Staked</th>
                  <th className="pb-2">P/L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {byBettor.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-2 font-medium text-slate-900 dark:text-slate-100">{row.label}</td>
                    <td className="py-2 pr-2 font-mono text-slate-700 dark:text-slate-300">{row.n}</td>
                    <td className="py-2 pr-2 font-mono text-slate-700 dark:text-slate-300">${row.stake.toFixed(2)}</td>
                    <td className="py-2 font-mono text-slate-900 dark:text-slate-100">${row.pl.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
