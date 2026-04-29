"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Orbit, Sparkles, Table2, Users } from "lucide-react";
import { buttonPrimaryClass, buttonSecondaryClass } from "@/lib/form-styles";
import { Card } from "@/components/ui/card";

const ease = [0.16, 1, 0.3, 1] as const;

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.1, delayChildren: 0.04 },
  },
};

const item = {
  hidden: { opacity: 0, y: 26, filter: "blur(12px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease },
  },
};

export function HomeLanding() {
  return (
    <div className="relative flex min-h-full flex-1 flex-col px-4 py-16 sm:px-6 sm:py-24">
      <motion.div
        className="mx-auto flex w-full max-w-3xl flex-col items-center text-center"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <motion.div
          variants={item}
          className="inline-flex items-center gap-2 rounded-full border border-violet-200/90 bg-violet-50/95 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-violet-800 dark:border-violet-700/60 dark:bg-violet-950/55 dark:text-violet-200"
        >
          <Orbit className="h-3.5 w-3.5 motion-safe:animate-spin" style={{ animationDuration: "12s" }} aria-hidden />
          Bet tracker
        </motion.div>

        <motion.h1
          variants={item}
          className="mt-6 max-w-[18ch] text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:max-w-none sm:text-4xl md:text-5xl md:leading-[1.1]"
        >
          Sports log &amp; social predictions
        </motion.h1>

        <motion.p variants={item} className="mt-4 max-w-xl text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
          Track casinos, bettors, odds, and P/L in one place — and keep{" "}
          <strong className="font-semibold text-slate-800 dark:text-slate-200">Mark My Word</strong> moments separate when
          you want to remember who said what.
        </motion.p>

        <motion.div
          variants={item}
          className="mt-8 flex w-full flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4"
        >
          <Link href="/login" className={`${buttonPrimaryClass} inline-flex sm:w-auto sm:min-w-[160px]`}>
            Sign in
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
          </Link>
          <Link href="/signup" className={`${buttonSecondaryClass} sm:w-auto sm:min-w-[160px]`}>
            Create account
          </Link>
        </motion.div>

        <motion.div variants={item} className="mt-10 grid w-full gap-3 sm:grid-cols-3">
          <Card hover padding="md" className="text-left">
            <Table2 className="h-5 w-5 text-violet-600 dark:text-violet-400" aria-hidden />
            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Bet log</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Filters, reconciliation, balances.</p>
            <Link
              href="/bets"
              className="mt-3 inline-flex text-xs font-semibold text-violet-700 underline-offset-2 hover:underline dark:text-violet-300"
            >
              Open bet log
            </Link>
          </Card>
          <Card hover padding="md" className="text-left">
            <Users className="h-5 w-5 text-sky-600 dark:text-sky-400" aria-hidden />
            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Mark My Word</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Predictions and check-back dates.</p>
            <Link
              href="/betting-with-people"
              className="mt-3 inline-flex text-xs font-semibold text-violet-700 underline-offset-2 hover:underline dark:text-violet-300"
            >
              Open predictions
            </Link>
          </Card>
          <Card hover padding="md" className="text-left sm:col-span-1">
            <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden />
            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Dashboard</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Signed-in home and shortcuts.</p>
            <Link
              href="/dashboard"
              className="mt-3 inline-flex text-xs font-semibold text-violet-700 underline-offset-2 hover:underline dark:text-violet-300"
            >
              Go to dashboard
            </Link>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
