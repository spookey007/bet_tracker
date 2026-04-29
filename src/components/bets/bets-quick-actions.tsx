"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { BetRow } from "@/types/bet";
import { inputClass } from "@/lib/form-styles";

export function BetQuickActions({ bet, onChange }: { bet: BetRow; onChange: () => void }) {
  const [pl, setPl] = useState(bet.profitLoss ?? "");

  const toggleRec = async () => {
    await fetch(`/api/bets/${bet.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ reconciled: !bet.reconciled }),
    });
    onChange();
  };

  const settle = async (r: "WIN" | "LOSS") => {
    await fetch(`/api/bets/${bet.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ result: r, profitLoss: Number(pl || 0) }),
    });
    onChange();
  };

  if (bet.result === "PENDING") {
    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <input
          className={`${inputClass} w-full sm:max-w-[7rem] sm:py-2`}
          placeholder="P/L $"
          value={pl}
          onChange={(e) => setPl(e.target.value)}
        />
        <div className="flex gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            className="rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-violet-900/25"
            onClick={() => settle("WIN")}
          >
            Win
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white shadow-sm dark:bg-rose-600"
            onClick={() => settle("LOSS")}
          >
            Loss
          </motion.button>
        </div>
        <button type="button" className="text-left text-xs font-medium text-slate-600 underline dark:text-slate-400" onClick={toggleRec}>
          Toggle reconciled
        </button>
      </div>
    );
  }

  return (
    <button type="button" className="text-xs font-medium text-slate-600 underline dark:text-slate-400" onClick={toggleRec}>
      {bet.reconciled ? "Unmark reconciled" : "Mark reconciled"}
    </button>
  );
}
