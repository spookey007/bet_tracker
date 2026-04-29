"use client";

import { motion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

export function DashboardIntro() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, filter: "blur(8px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.45, ease }}
      className="brand-card rounded-xl border border-violet-200/70 bg-gradient-to-br from-violet-50/95 via-white to-sky-50/50 p-5 dark:border-violet-800/40 dark:from-violet-950/35 dark:via-slate-950/20 dark:to-sky-950/15"
    >
      <p className="text-sm font-semibold text-violet-900 dark:text-violet-100">Tip</p>
      <p className="mt-1 text-sm leading-relaxed text-violet-950 dark:text-violet-50">
        Use the sidebar on desktop or the menu on your phone. Your session stays in sync across both.
      </p>
    </motion.div>
  );
}
