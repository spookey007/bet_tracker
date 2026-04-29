"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, MessageSquareQuote, Sparkles } from "lucide-react";
import type { ApiEnvelope } from "@/types/api";
import { buttonPrimaryNarrowClass, buttonSecondaryClass, inputClass, labelClass } from "@/lib/form-styles";
import { Card, EmptyState, StatCard } from "@/components/ui/card";

type Prediction = {
  id: string;
  speaker: string;
  statement: string;
  resolveBy: string;
  location: string | null;
  participantsNote: string | null;
  resolved: boolean;
  outcomeNote: string | null;
  createdAt: string;
};

const listEase = [0.16, 1, 0.3, 1] as const;

const listParent = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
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

export default function BettingWithPeoplePage() {
  const [items, setItems] = useState<Prediction[]>([]);
  const [speaker, setSpeaker] = useState("");
  const [statement, setStatement] = useState("");
  const [resolveBy, setResolveBy] = useState("");
  const [location, setLocation] = useState("");
  const [participantsNote, setParticipantsNote] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/predictions", { credentials: "include" });
      const j = (await res.json()) as ApiEnvelope<{ predictions: Prediction[] }>;
      if (j.success) setItems(j.data.predictions);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const stats = useMemo(() => {
    const open = items.filter((p) => !p.resolved).length;
    const done = items.filter((p) => p.resolved).length;
    return { open, done, total: items.length };
  }, [items]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/predictions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        speaker,
        statement,
        resolveBy: new Date(resolveBy).toISOString(),
        location: location || undefined,
        participantsNote: participantsNote || undefined,
      }),
    });
    const j = (await res.json()) as ApiEnvelope<unknown>;
    if (j.success) {
      setSpeaker("");
      setStatement("");
      setResolveBy("");
      setLocation("");
      setParticipantsNote("");
      void load();
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10">
      <motion.div
        initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.45, ease: listEase }}
      >
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">Betting with people</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
          <strong className="font-semibold text-slate-800 dark:text-slate-200">Mark My Word</strong> — record who said
          what, when to check back, and who was there. Separate from the sports bet log.
        </p>
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Open"
          value={String(stats.open)}
          sub="Awaiting check-back"
          icon={Clock}
          iconClass="text-amber-600 dark:text-amber-400"
          index={0}
          valuesReady={!loading}
        />
        <StatCard
          label="Resolved"
          value={String(stats.done)}
          sub="Recorded outcomes"
          icon={CheckCircle2}
          iconClass="text-violet-600 dark:text-violet-400"
          index={1}
          valuesReady={!loading}
        />
        <StatCard
          label="Total logged"
          value={String(stats.total)}
          sub="All predictions"
          icon={Sparkles}
          iconClass="text-sky-600 dark:text-sky-400"
          index={2}
          valuesReady={!loading}
        />
      </div>

      <Card hover className="p-4 sm:p-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4 dark:border-slate-700/80">
          <MessageSquareQuote className="h-5 w-5 text-violet-600 dark:text-violet-400" aria-hidden />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Log a prediction</h2>
        </div>
        <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelClass + " sm:col-span-1"}>
            Who said it
            <input className={inputClass} value={speaker} onChange={(e) => setSpeaker(e.target.value)} required />
          </label>
          <label className={labelClass + " sm:col-span-2"}>
            Statement
            <textarea className={inputClass + " min-h-[88px] resize-y"} value={statement} onChange={(e) => setStatement(e.target.value)} required />
          </label>
          <label className={labelClass}>
            Check back by
            <input className={inputClass} type="datetime-local" value={resolveBy} onChange={(e) => setResolveBy(e.target.value)} required />
          </label>
          <label className={labelClass}>
            Location <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
            <input className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} />
          </label>
          <label className={labelClass + " sm:col-span-2"}>
            Participants / notes <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
            <input className={inputClass} value={participantsNote} onChange={(e) => setParticipantsNote(e.target.value)} />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className={buttonPrimaryNarrowClass + " w-full min-w-[200px] sm:w-auto"}>
              Save prediction
            </button>
          </div>
        </form>
      </Card>

      <section>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Your predictions</h2>
        {loading ? (
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Loading…</p>
        ) : items.length === 0 ? (
          <div className="mt-4">
            <EmptyState message="No predictions yet" sub="Add one above — they’ll show here as responsive cards on any screen size." />
          </div>
        ) : (
          <motion.ul
            className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            variants={listParent}
            initial="hidden"
            animate="show"
          >
            {items.map((p) => (
              <motion.li key={p.id} layout variants={listItem}>
                <PredictionCard p={p} onChange={() => void load()} />
              </motion.li>
            ))}
          </motion.ul>
        )}
      </section>
    </div>
  );
}

function PredictionCard({ p, onChange }: { p: Prediction; onChange: () => void }) {
  const due = new Date(p.resolveBy);
  const borderTone = p.resolved
    ? "ring-1 ring-slate-200/90 dark:ring-slate-600/80"
    : "ring-1 ring-amber-200/90 dark:ring-amber-900/50";
  const tint = p.resolved ? "bg-slate-50/80 dark:bg-slate-950/40" : "bg-amber-50/50 dark:bg-amber-950/15";

  return (
    <Card hover className={`flex h-full flex-col p-4 sm:p-5 ${borderTone} ${tint}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        <span className="truncate text-slate-800 dark:text-slate-200">{p.speaker}</span>
        <span className="text-slate-300 dark:text-slate-600">·</span>
        <time dateTime={p.resolveBy} className="tabular-nums">
          {due.toLocaleString()}
        </time>
        {p.resolved ? (
          <span className="ml-auto rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-900 dark:bg-violet-950/80 dark:text-violet-200">
            Resolved
          </span>
        ) : (
          <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-950 dark:bg-amber-950/60 dark:text-amber-100">
            Open
          </span>
        )}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100">{p.statement}</p>
      {(p.location || p.participantsNote) && (
        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {p.location && <span>Where: {p.location}. </span>}
          {p.participantsNote}
        </p>
      )}
      {p.resolved && p.outcomeNote ? (
        <p className="mt-2 rounded-xl bg-white/80 px-3 py-2 text-sm text-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
          Outcome: {p.outcomeNote}
        </p>
      ) : null}
      <div className="mt-auto border-t border-slate-200/80 pt-4 dark:border-slate-700/80">
        <PredictionActions p={p} onChange={onChange} />
      </div>
    </Card>
  );
}

function PredictionActions({ p, onChange }: { p: Prediction; onChange: () => void }) {
  const [outcome, setOutcome] = useState(p.outcomeNote ?? "");

  const mark = async (resolved: boolean) => {
    await fetch(`/api/predictions/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ resolved, outcomeNote: outcome || null }),
    });
    onChange();
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <input
        className={inputClass + " flex-1 text-sm"}
        placeholder="Outcome note when you check back…"
        value={outcome}
        onChange={(e) => setOutcome(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {!p.resolved ? (
          <button type="button" className={buttonPrimaryNarrowClass + " px-4 py-2 text-xs sm:text-sm"} onClick={() => mark(true)}>
            Mark resolved
          </button>
        ) : (
          <button type="button" className={buttonSecondaryClass + " px-4 py-2 text-xs sm:text-sm"} onClick={() => mark(false)}>
            Mark open
          </button>
        )}
      </div>
    </div>
  );
}
