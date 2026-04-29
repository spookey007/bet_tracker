"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleDollarSign, Percent, PlusCircle, Scale, TicketPercent, Wallet, WalletCards } from "lucide-react";
import type { ApiEnvelope } from "@/types/api";
import type { ErrorCode } from "@/lib/error-codes";
import { buttonPrimaryClass, buttonSecondaryClass, inputClass, labelClass } from "@/lib/form-styles";
import { Card, EmptyState, Modal, StatCard } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { BetsDataTable } from "@/components/bets/bets-table";
import { BetQuickActions } from "@/components/bets/bets-quick-actions";
import type { BetRow } from "@/types/bet";
import { BET_CHANNEL_LABELS, BET_ENTRY_STYLE_LABELS } from "@/types/bet";

type Summary = {
  pendingBetCount: number;
  pendingStakeTotal: string;
  profitLossUnreconciled: string;
  profitLossReconciled: string;
  commissionHintAt10Percent: string;
  balancesByCasino: { casinoId: string; name: string; balance: string }[];
};

const sports = [
  { v: "", l: "All sports" },
  { v: "FOOTBALL", l: "Football" },
  { v: "BASKETBALL", l: "Basketball" },
  { v: "BASEBALL", l: "Baseball" },
  { v: "OTHER", l: "Other" },
];

const channels = [
  { v: "", l: "All channels" },
  { v: "APP", l: BET_CHANNEL_LABELS.APP },
  { v: "WEBSITE", l: BET_CHANNEL_LABELS.WEBSITE },
  { v: "PHONE_CALL", l: BET_CHANNEL_LABELS.PHONE_CALL },
  { v: "RETAIL", l: BET_CHANNEL_LABELS.RETAIL },
  { v: "OTHER", l: BET_CHANNEL_LABELS.OTHER },
];

const listEase = [0.16, 1, 0.3, 1] as const;

const listParent = {
  hidden: {},
  show: { transition: { staggerChildren: 0.075 } },
};

const listItem = {
  hidden: { opacity: 0, y: 16, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.4, ease: listEase },
  },
};

function resultBadgeClass(r: string, reconciled: boolean) {
  const strike = reconciled ? "opacity-65 line-through decoration-slate-400" : "";
  if (r === "WIN") return `bg-sky-100 text-sky-950 ring-1 ring-sky-200/90 dark:bg-sky-950/70 dark:text-sky-100 dark:ring-sky-800 ${strike}`;
  if (r === "LOSS") return `bg-rose-100 text-rose-900 ring-1 ring-rose-200/80 dark:bg-rose-950/70 dark:text-rose-100 dark:ring-rose-900 ${strike}`;
  return `bg-amber-100 text-amber-950 ring-1 ring-amber-200/80 dark:bg-amber-950/50 dark:text-amber-100 dark:ring-amber-900 ${strike}`;
}

export default function BetsPage() {
  const toast = useToast();
  const [bets, setBets] = useState<BetRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [casinos, setCasinos] = useState<
    { id: string; name: string; balance?: string; websiteUrl?: string | null; notes?: string | null }[]
  >([]);
  const [bettors, setBettors] = useState<{ id: string; label: string }[]>([]);
  const [bettingApps, setBettingApps] = useState<{ id: string; name: string }[]>([]);
  const [group, setGroup] = useState<"all" | "open" | "settled">("all");
  const [sport, setSport] = useState("");
  const [casinoId, setCasinoId] = useState("");
  const [bettingAppId, setBettingAppId] = useState("");
  const [placedVia, setPlacedVia] = useState("");
  const [reconciled, setReconciled] = useState<"all" | "true" | "false">("all");
  const [err, setErr] = useState<{ code?: ErrorCode; message: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [columnVisibility, setColumnVisibility] = useState({
    sport: true,
    app: true,
    channel: true,
    entryStyle: true,
    payout: true,
    commission: true,
    notes: true,
  });

  useEffect(() => {
    const q960 = window.matchMedia("(min-width: 960px)");
    const q1280 = window.matchMedia("(min-width: 1280px)");
    const sync = () => {
      setColumnVisibility({
        sport: q960.matches,
        app: q960.matches,
        channel: q960.matches,
        entryStyle: q960.matches,
        payout: q1280.matches,
        commission: q1280.matches,
        notes: q1280.matches,
      });
    };
    sync();
    q960.addEventListener("change", sync);
    q1280.addEventListener("change", sync);
    return () => {
      q960.removeEventListener("change", sync);
      q1280.removeEventListener("change", sync);
    };
  }, []);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (group === "open") p.set("group", "open");
    if (group === "settled") p.set("group", "settled");
    if (sport) p.set("sport", sport);
    if (casinoId) p.set("casinoId", casinoId);
    if (bettingAppId) p.set("bettingAppId", bettingAppId);
    if (placedVia) p.set("placedVia", placedVia);
    if (reconciled === "true" || reconciled === "false") p.set("reconciled", reconciled);
    return p.toString();
  }, [group, sport, casinoId, bettingAppId, placedVia, reconciled]);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const [rb, rs, rc, rbt, rba] = await Promise.all([
        fetch(`/api/bets?${query}`, { credentials: "include" }),
        fetch("/api/bets/summary", { credentials: "include" }),
        fetch("/api/casinos", { credentials: "include" }),
        fetch("/api/bettors", { credentials: "include" }),
        fetch("/api/betting-apps", { credentials: "include" }),
      ]);
      const [jb, js, jc, jbt, jba] = (await Promise.all([
        rb.json(),
        rs.json(),
        rc.json(),
        rbt.json(),
        rba.json(),
      ])) as [
        ApiEnvelope<{ bets: BetRow[] }>,
        ApiEnvelope<Summary>,
        ApiEnvelope<{ casinos: { id: string; name: string; balance?: string; websiteUrl?: string | null; notes?: string | null }[] }>,
        ApiEnvelope<{ bettors: { id: string; label: string }[] }>,
        ApiEnvelope<{ bettingApps: { id: string; name: string }[] }>,
      ];
      if (!jb.success) {
        setErr({ code: jb.error.code, message: jb.error.message });
        toast.error(jb.error.message);
        return;
      }
      if (!js.success || !jc.success || !jbt.success || !jba.success) {
        const msg = "Failed to load summary or catalog.";
        setErr({ message: msg });
        toast.error(msg);
        return;
      }
      setBets(jb.data.bets);
      setSummary(js.data);
      setCasinos(jc.data.casinos);
      setBettors(jbt.data.bettors);
      setBettingApps(jba.data.bettingApps);
    } finally {
      setLoading(false);
    }
  }, [query, toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const statsValuesReady = Boolean(summary) && !loading;

  return (
    <div className="space-y-8 sm:space-y-10">
      <motion.div
        initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.45, ease: listEase }}
      >
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">Bet log</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
          Track by sportsbook and bettor, filter by sport and status, and reconcile when you&apos;ve settled up — same
          structure as your spreadsheet.
        </p>
      </motion.div>

      <AnimatePresence>
        {err ? (
          <motion.div
            key="err"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100"
          >
            {err.code ? <span className="font-mono text-xs opacity-80">{err.code}: </span> : null}
            {err.message}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
        <StatCard
          label="Open bets"
          value={summary ? String(summary.pendingBetCount) : "0"}
          sub={summary ? `Stake out $${summary.pendingStakeTotal}` : undefined}
          subTone="dynamic"
          icon={TicketPercent}
          iconClass="text-amber-600 dark:text-amber-400"
          index={0}
          valuesReady={statsValuesReady}
          compact
        />
        <StatCard
          label="P/L (not reconciled)"
          value={summary ? `$${summary.profitLossUnreconciled}` : "$0.00"}
          icon={Scale}
          iconClass="text-sky-600 dark:text-sky-400"
          index={1}
          valuesReady={statsValuesReady}
          compact
        />
        <StatCard
          label="P/L (reconciled)"
          value={summary ? `$${summary.profitLossReconciled}` : "$0.00"}
          icon={Wallet}
          iconClass="text-violet-600 dark:text-violet-400"
          index={2}
          valuesReady={statsValuesReady}
          compact
        />
        <StatCard
          label="10% commission hint"
          value={summary ? `$${summary.commissionHintAt10Percent}` : "$0.00"}
          sub="Reconciled net profit only"
          icon={Percent}
          iconClass="text-indigo-600 dark:text-indigo-400"
          index={3}
          valuesReady={statsValuesReady}
          compact
        />
      </div>

      <Card hover className="p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">Balances by sportsbook</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {!statsValuesReady ? (
            <>
              {[0, 1, 2, 3].map((i) => (
                <li
                  key={i}
                  className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200/90 dark:bg-slate-950/90 dark:ring-slate-700/80"
                >
                  <CircleDollarSign className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" aria-hidden />
                  <span className="h-4 w-24 animate-pulse rounded bg-slate-200/90 dark:bg-slate-700/80" aria-hidden />
                  <span className="h-4 w-14 animate-pulse rounded bg-slate-200/90 dark:bg-slate-700/80" aria-hidden />
                </li>
              ))}
            </>
          ) : (
            (summary?.balancesByCasino ?? []).map((b, i) => (
              <motion.li
                key={b.casinoId}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-slate-200/90 dark:bg-slate-950/90 dark:ring-slate-700/80"
              >
                <CircleDollarSign className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden />
                <span className="font-medium text-gray-800 dark:text-slate-200">{b.name}</span>
                <span className="font-mono text-gray-600 dark:text-slate-400">${b.balance}</span>
              </motion.li>
            ))
          )}
        </ul>
      </Card>

      <BetLogModals
        casinos={casinos}
        bettors={bettors}
        bettingApps={bettingApps}
        onDone={() => void load()}
        onCatalogChange={() => void load()}
      />

      <Card className="p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">Filters</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <FilterSelect
            label="View"
            value={group}
            onChange={(v) => setGroup(v as typeof group)}
            options={[
              { v: "all", l: "All" },
              { v: "open", l: "Open (pending)" },
              { v: "settled", l: "Settled (W/L)" },
            ]}
          />
          <FilterSelect label="Sport" value={sport} onChange={setSport} options={sports.map((s) => ({ v: s.v, l: s.l }))} />
          <FilterSelect
            label="Sportsbook"
            value={casinoId}
            onChange={setCasinoId}
            options={[{ v: "", l: "All" }, ...casinos.map((c) => ({ v: c.id, l: c.name }))]}
          />
          <FilterSelect
            label="App"
            value={bettingAppId}
            onChange={setBettingAppId}
            options={[{ v: "", l: "All" }, ...bettingApps.map((a) => ({ v: a.id, l: a.name }))]}
          />
          <FilterSelect label="Channel" value={placedVia} onChange={setPlacedVia} options={channels} />
          <FilterSelect
            label="Reconciled"
            value={reconciled}
            onChange={(v) => setReconciled(v as typeof reconciled)}
            options={[
              { v: "all", l: "All" },
              { v: "false", l: "Not reconciled" },
              { v: "true", l: "Reconciled" },
            ]}
          />
        </div>
      </Card>

      {/* Mobile cards */}
      <div className="sm:hidden">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/80" />
            ))}
          </div>
        ) : bets.length === 0 ? (
          <EmptyState message="No bets match these filters." sub="Try changing filters or add a new bet above." />
        ) : (
          <motion.ul className="space-y-3" variants={listParent} initial="hidden" animate="show">
            {bets.map((b) => (
              <motion.li key={b.id} variants={listItem} layout>
                <BetMobileCard bet={b} onChange={() => void load()} badgeClass={resultBadgeClass} />
              </motion.li>
            ))}
          </motion.ul>
        )}
      </div>

      {/* Tablet / desktop: TanStack Table + horizontal scroll */}
      <Card className="hidden overflow-hidden p-0 sm:block">
        <BetsDataTable
          data={bets}
          loading={loading}
          resultBadgeClass={resultBadgeClass}
          onRowChange={() => void load()}
          columnVisibility={columnVisibility}
        />
      </Card>
    </div>
  );
}

function BetMobileCard({
  bet,
  onChange,
  badgeClass,
}: {
  bet: BetRow;
  onChange: () => void;
  badgeClass: (r: string, rec: boolean) => string;
}) {
  const ch = BET_CHANNEL_LABELS[bet.placedVia] ?? bet.placedVia;
  const typeLabel = BET_ENTRY_STYLE_LABELS[bet.entryStyle] ?? bet.entryStyle;
  const metaBits = [typeLabel, bet.bettingApp?.name, bet.placedVia !== "OTHER" ? ch : null].filter(Boolean);
  return (
    <Card hover className="p-4" padding="md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-600 dark:text-slate-400">{new Date(bet.placedAt).toLocaleString()}</p>
          <p className="mt-1 font-semibold text-gray-900 dark:text-slate-100">{bet.description}</p>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
            {bet.casino?.name ?? "—"} · {bet.bettor?.label ?? "—"} · {bet.sport}
            {metaBits.length ? ` · ${metaBits.join(" · ")}` : ""}
          </p>
          {bet.notes ? (
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{bet.notes}</p>
          ) : null}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass(bet.result, bet.reconciled)}`}>
          {bet.result}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-xl bg-gray-50 py-2 dark:bg-slate-900/80">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">Odds</p>
          <p className="font-mono text-gray-900 dark:text-slate-100">{bet.odds}</p>
        </div>
        <div className="rounded-xl bg-gray-50 py-2 dark:bg-slate-900/80">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">Stake</p>
          <p className="font-mono font-semibold text-gray-900 dark:text-slate-100">${bet.amountStaked}</p>
        </div>
        <div className="rounded-xl bg-gray-50 py-2 dark:bg-slate-900/80">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">P/L</p>
          <p className="font-mono font-semibold text-gray-900 dark:text-slate-100">{bet.profitLoss != null ? `$${bet.profitLoss}` : "—"}</p>
        </div>
      </div>
      {bet.payout != null || bet.commissionAmount != null ? (
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
          {bet.payout != null ? (
            <span>
              Payout <span className="font-mono font-medium text-slate-800 dark:text-slate-200">${bet.payout}</span>
            </span>
          ) : null}
          {bet.commissionAmount != null ? (
            <span>
              Comm. <span className="font-mono font-medium text-slate-800 dark:text-slate-200">${bet.commissionAmount}</span>
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="mt-4 border-t border-gray-100 pt-3 dark:border-slate-800">
        <BetQuickActions bet={bet} onChange={onChange} />
      </div>
    </Card>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { v: string; l: string }[];
}) {
  return (
    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
      {label}
      <select className={`${inputClass} mt-1.5 min-w-0`} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.v || "all"} value={o.v}>
            {o.l}
          </option>
        ))}
      </select>
    </label>
  );
}

function BetLogModals({
  casinos,
  bettors,
  bettingApps,
  onDone,
  onCatalogChange,
}: {
  casinos: { id: string; name: string; websiteUrl?: string | null; notes?: string | null }[];
  bettors: { id: string; label: string }[];
  bettingApps: { id: string; name: string }[];
  onDone: () => void;
  onCatalogChange: () => void;
}) {
  const toast = useToast();
  const [betOpen, setBetOpen] = useState(false);
  const [depOpen, setDepOpen] = useState(false);
  const [newCasino, setNewCasino] = useState("");
  const [newCasinoSite, setNewCasinoSite] = useState("");
  const [newCasinoNotes, setNewCasinoNotes] = useState("");
  const [newBettor, setNewBettor] = useState("");
  const [newBettingApp, setNewBettingApp] = useState("");
  const [depCasino, setDepCasino] = useState("");
  const [depAmt, setDepAmt] = useState("");
  const [casinoId, setCasinoId] = useState<string | null>(null);
  const [bettorPick, setBettorPick] = useState("");
  const [bettingAppPickId, setBettingAppPickId] = useState<string | null>(null);
  const [sport, setSport] = useState("OTHER");
  const [entryStyle, setEntryStyle] = useState("IN_PERSON");
  const [payoutStr, setPayoutStr] = useState("");
  const [commissionStr, setCommissionStr] = useState("");
  const [placedViaPick, setPlacedViaPick] = useState("OTHER");
  const [description, setDescription] = useState("");
  const [betNotes, setBetNotes] = useState("");
  const [odds, setOdds] = useState("");
  const [amount, setAmount] = useState("");
  const [result, setResult] = useState("PENDING");
  const [profitLoss, setProfitLoss] = useState("");
  const [busy, setBusy] = useState(false);

  const effectiveCasinoId = casinoId && casinos.some((c) => c.id === casinoId) ? casinoId : (casinos[0]?.id ?? "");
  const effectiveBettorId = bettorPick && bettors.some((b) => b.id === bettorPick) ? bettorPick : "";
  const effectiveDepCasino = depCasino && casinos.some((c) => c.id === depCasino) ? depCasino : (casinos[0]?.id ?? "");
  const effectiveBettingAppId =
    bettingAppPickId && bettingApps.some((a) => a.id === bettingAppPickId) ? bettingAppPickId : "";

  const addCasino = async () => {
    if (!newCasino.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/casinos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: newCasino.trim(),
          websiteUrl: newCasinoSite.trim() || undefined,
          notes: newCasinoNotes.trim() || undefined,
        }),
      });
      const j = (await res.json()) as ApiEnvelope<unknown>;
      if (j.success) {
        setNewCasino("");
        setNewCasinoSite("");
        setNewCasinoNotes("");
        toast.success("Sportsbook added.");
        onCatalogChange();
      } else {
        toast.error(j.error.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const addBettor = async () => {
    if (!newBettor.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/bettors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ label: newBettor.trim() }),
      });
      const j = (await res.json()) as ApiEnvelope<unknown>;
      if (j.success) {
        setNewBettor("");
        toast.success("Bettor added.");
        onCatalogChange();
      } else {
        toast.error(j.error.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const addBettingApp = async () => {
    if (!newBettingApp.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/betting-apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newBettingApp.trim() }),
      });
      const j = (await res.json()) as ApiEnvelope<unknown>;
      if (j.success) {
        setNewBettingApp("");
        toast.success("App / surface added.");
        onCatalogChange();
      } else {
        toast.error(j.error.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const addBet = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        casinoId: effectiveCasinoId,
        sport,
        entryStyle,
        description,
        odds,
        amountStaked: Number(amount),
        result,
        placedVia: placedViaPick,
      };
      if (effectiveBettorId) body.bettorId = effectiveBettorId;
      if (effectiveBettingAppId) body.bettingAppId = effectiveBettingAppId;
      if (betNotes.trim()) body.notes = betNotes.trim();
      if (payoutStr.trim()) body.payout = Number(payoutStr);
      if (commissionStr.trim()) body.commissionAmount = Number(commissionStr);
      if (result !== "PENDING") body.profitLoss = Number(profitLoss || 0);
      const res = await fetch("/api/bets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const j = (await res.json()) as ApiEnvelope<unknown>;
      if (j.success) {
        setDescription("");
        setBetNotes("");
        setOdds("");
        setAmount("");
        setProfitLoss("");
        setPayoutStr("");
        setCommissionStr("");
        setEntryStyle("IN_PERSON");
        setResult("PENDING");
        setPlacedViaPick("OTHER");
        toast.success("Bet saved.");
        setBetOpen(false);
        onDone();
      } else {
        toast.error(j.error.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const deposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ casinoId: effectiveDepCasino, amount: Number(depAmt), note: "Deposit" }),
      });
      const j = (await res.json()) as ApiEnvelope<unknown>;
      if (j.success) {
        setDepAmt("");
        toast.success("Top-up recorded.");
        setDepOpen(false);
        onDone();
      } else {
        toast.error(j.error.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={() => setBetOpen(true)}
          className={`${buttonPrimaryClass} inline-flex w-full items-center justify-center gap-2 sm:w-auto`}
        >
          <PlusCircle className="h-4 w-4 shrink-0" aria-hidden />
          Add bet
        </button>
        <button
          type="button"
          onClick={() => setDepOpen(true)}
          className={`${buttonSecondaryClass} inline-flex w-full items-center justify-center gap-2 sm:w-auto`}
        >
          <WalletCards className="h-4 w-4 shrink-0" aria-hidden />
          Record top-up
        </button>
      </div>

      <Modal
        open={betOpen}
        onClose={() => setBetOpen(false)}
        title="Add bet"
        description="Same fields as your spreadsheet — optional payout, commission, and placed-by."
        size="lg"
      >
        <form onSubmit={addBet} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              Placed by <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
              <select className={inputClass} value={effectiveBettorId} onChange={(e) => setBettorPick(e.target.value)}>
                <option value="">(none)</option>
                {bettors.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Sportsbook
              <select className={inputClass} value={effectiveCasinoId} onChange={(e) => setCasinoId(e.target.value)} required>
                {casinos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Sport
              <select className={inputClass} value={sport} onChange={(e) => setSport(e.target.value)}>
                {sports
                  .filter((s) => s.v)
                  .map((s) => (
                    <option key={s.v} value={s.v}>
                      {s.l}
                    </option>
                  ))}
              </select>
            </label>
            <label className={labelClass}>
              Result
              <select className={inputClass} value={result} onChange={(e) => setResult(e.target.value)}>
                <option value="PENDING">Pending</option>
                <option value="WIN">Win</option>
                <option value="LOSS">Loss</option>
              </select>
            </label>
            <label className={labelClass}>
              Betting app
              <select className={inputClass} value={effectiveBettingAppId} onChange={(e) => setBettingAppPickId(e.target.value || null)}>
                <option value="">(none)</option>
                {bettingApps.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Channel
              <select className={inputClass} value={placedViaPick} onChange={(e) => setPlacedViaPick(e.target.value)}>
                {channels
                  .filter((c) => c.v)
                  .map((c) => (
                    <option key={c.v} value={c.v}>
                      {c.l}
                    </option>
                  ))}
              </select>
            </label>
            <label className={labelClass}>
              Type <span className="font-normal text-slate-500 dark:text-slate-400">(App / In-person)</span>
              <select className={inputClass} value={entryStyle} onChange={(e) => setEntryStyle(e.target.value)}>
                <option value="IN_PERSON">In-person</option>
                <option value="APP">App</option>
              </select>
            </label>
          </div>
          <label className={labelClass}>
            Bet (description)
            <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} required />
          </label>
          <label className={labelClass}>
            Notes <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
            <textarea className={`${inputClass} min-h-[72px] resize-y`} value={betNotes} onChange={(e) => setBetNotes(e.target.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              Odds
              <input className={inputClass} value={odds} onChange={(e) => setOdds(e.target.value)} required />
            </label>
            <label className={labelClass}>
              Amount staked ($)
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputClass}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              Payout ($) <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputClass}
                value={payoutStr}
                onChange={(e) => setPayoutStr(e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Commission ($) <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
              <input
                type="number"
                step="0.01"
                className={inputClass}
                value={commissionStr}
                onChange={(e) => setCommissionStr(e.target.value)}
              />
            </label>
          </div>
          {result !== "PENDING" ? (
            <label className={labelClass}>
              Profit / loss ($) — net for this bet
              <input
                type="number"
                step="0.01"
                className={inputClass}
                value={profitLoss}
                onChange={(e) => setProfitLoss(e.target.value)}
                required
              />
            </label>
          ) : null}
          <button type="submit" disabled={busy} className={`${buttonPrimaryClass} w-full sm:w-auto`}>
            Save bet
          </button>
        </form>
        {/* <div className="mt-6 space-y-3 border-t border-gray-100 pt-4 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Catalog shortcuts</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
            <input
              className={`${inputClass} min-w-0 sm:max-w-[11rem]`}
              placeholder="New sportsbook"
              value={newCasino}
              onChange={(e) => setNewCasino(e.target.value)}
            />
            <input
              className={`${inputClass} min-w-0 sm:max-w-[12rem]`}
              placeholder="Sportsbook URL (optional)"
              value={newCasinoSite}
              onChange={(e) => setNewCasinoSite(e.target.value)}
            />
            <input
              className={`${inputClass} min-w-0 sm:max-w-[12rem]`}
              placeholder="Sportsbook notes (optional)"
              value={newCasinoNotes}
              onChange={(e) => setNewCasinoNotes(e.target.value)}
            />
            <button type="button" className={buttonSecondaryClass} onClick={() => void addCasino()}>
              Add sportsbook
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
            <input
              className={`${inputClass} min-w-0 sm:max-w-[9rem]`}
              placeholder="Bettor code"
              value={newBettor}
              onChange={(e) => setNewBettor(e.target.value)}
            />
            <button type="button" className={buttonSecondaryClass} onClick={() => void addBettor()}>
              Add bettor
            </button>
            <input
              className={`${inputClass} min-w-0 sm:max-w-[11rem]`}
              placeholder="New app / surface"
              value={newBettingApp}
              onChange={(e) => setNewBettingApp(e.target.value)}
            />
            <button type="button" className={buttonSecondaryClass} onClick={() => void addBettingApp()}>
              Add app
            </button>
          </div>
        </div> */}
      </Modal>

      <Modal
        open={depOpen}
        onClose={() => setDepOpen(false)}
        title="Deposit / top-up"
        description="Record funds you add to a sportsbook so wallet balances match your sheet."
      >
        <form onSubmit={deposit} className="space-y-4">
          <label className={labelClass}>
            Sportsbook
            <select className={inputClass} value={effectiveDepCasino} onChange={(e) => setDepCasino(e.target.value)}>
              {casinos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Amount ($)
            <input
              type="number"
              step="0.01"
              min="0"
              className={inputClass}
              value={depAmt}
              onChange={(e) => setDepAmt(e.target.value)}
              required
            />
          </label>
          <button type="submit" disabled={busy} className={`${buttonPrimaryClass} w-full sm:w-auto`}>
            Record deposit
          </button>
        </form>
      </Modal>
    </>
  );
}
