"use client";

import { useMemo } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import type { BetRow } from "@/types/bet";
import { BET_CHANNEL_LABELS, BET_ENTRY_STYLE_LABELS } from "@/types/bet";
import { BetQuickActions } from "./bets-quick-actions";
import { EmptyState } from "@/components/ui/card";

const columnHelper = createColumnHelper<BetRow>();

type Props = {
  data: BetRow[];
  loading: boolean;
  resultBadgeClass: (r: string, reconciled: boolean) => string;
  onRowChange: () => void;
  /** Hide secondary columns on narrow viewports (still scrollable). */
  columnVisibility: VisibilityState;
};

export function BetsDataTable({ data, loading, resultBadgeClass, onRowChange, columnVisibility }: Props) {
  const columns = useMemo(
    () => [
      columnHelper.accessor("placedAt", {
        id: "placedAt",
        header: "When",
        cell: (ctx) => (
          <span className="whitespace-nowrap text-slate-600 dark:text-slate-400">
            {new Date(ctx.getValue()).toLocaleString()}
          </span>
        ),
        meta: { sticky: true } as { sticky?: boolean },
      }),
      columnHelper.display({
        id: "sportsbook",
        header: "Sportsbook",
        cell: ({ row }) => (
          <span className="font-medium text-slate-900 dark:text-slate-100">{row.original.casino?.name ?? "—"}</span>
        ),
      }),
      columnHelper.display({
        id: "bettor",
        header: "Bettor",
        cell: ({ row }) => <span className="text-slate-800 dark:text-slate-200">{row.original.bettor?.label ?? "—"}</span>,
      }),
      columnHelper.accessor("sport", {
        header: "Sport",
        cell: (ctx) => <span className="font-medium text-slate-700 dark:text-slate-300">{ctx.getValue()}</span>,
      }),
      columnHelper.display({
        id: "app",
        header: "App",
        cell: ({ row }) => (
          <span className="text-slate-700 dark:text-slate-300">{row.original.bettingApp?.name ?? "—"}</span>
        ),
      }),
      columnHelper.accessor("placedVia", {
        id: "channel",
        header: "Channel",
        cell: (ctx) => (
          <span className="text-slate-600 dark:text-slate-400">{BET_CHANNEL_LABELS[ctx.getValue()] ?? ctx.getValue()}</span>
        ),
      }),
      columnHelper.accessor("entryStyle", {
        id: "entryStyle",
        header: "Type",
        cell: (ctx) => (
          <span className="text-slate-600 dark:text-slate-400">{BET_ENTRY_STYLE_LABELS[ctx.getValue()] ?? ctx.getValue()}</span>
        ),
      }),
      columnHelper.accessor("description", {
        header: "Bet",
        cell: (ctx) => (
          <span className="max-w-[14rem] truncate text-slate-800 dark:text-slate-200" title={ctx.getValue()}>
            {ctx.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("notes", {
        header: "Notes",
        cell: (ctx) => {
          const v = ctx.getValue();
          if (!v) return <span className="text-slate-400 dark:text-slate-500">—</span>;
          return (
            <span className="max-w-[10rem] truncate text-slate-600 dark:text-slate-400" title={v}>
              {v}
            </span>
          );
        },
      }),
      columnHelper.accessor("odds", {
        header: "Odds",
        cell: (ctx) => <span className="font-mono text-xs text-slate-600 dark:text-slate-400">{ctx.getValue()}</span>,
      }),
      columnHelper.accessor("amountStaked", {
        header: "Stake",
        cell: (ctx) => <span className="font-mono text-slate-900 dark:text-slate-100">${ctx.getValue()}</span>,
      }),
      columnHelper.accessor("payout", {
        id: "payout",
        header: "Payout",
        cell: (ctx) => {
          const v = ctx.getValue();
          return <span className="font-mono text-slate-800 dark:text-slate-200">{v != null ? `$${v}` : "—"}</span>;
        },
      }),
      columnHelper.accessor("profitLoss", {
        header: "P/L",
        cell: (ctx) => {
          const v = ctx.getValue();
          return <span className="font-mono">{v != null ? `$${v}` : "—"}</span>;
        },
      }),
      columnHelper.accessor("commissionAmount", {
        id: "commission",
        header: "Comm.",
        cell: (ctx) => {
          const v = ctx.getValue();
          return <span className="font-mono text-slate-800 dark:text-slate-200">{v != null ? `$${v}` : "—"}</span>;
        },
      }),
      columnHelper.display({
        id: "result",
        header: "Result",
        cell: ({ row }) => (
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${resultBadgeClass(row.original.result, row.original.reconciled)}`}
          >
            {row.original.result}
            {row.original.reconciled ? " · rec." : ""}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => <BetQuickActions bet={row.original} onChange={onRowChange} />,
      }),
    ],
    [resultBadgeClass, onRowChange],
  );

  // TanStack Table: React Compiler skips memo here (library limitation).
  // eslint-disable-next-line react-hooks/incompatible-library -- useReactTable
  const table = useReactTable({
    data,
    columns,
    state: { columnVisibility },
    getCoreRowModel: getCoreRowModel(),
  });

  if (loading) {
    return (
      <div className="border-b border-slate-100 px-4 py-12 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
        Loading…
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="px-4 py-8">
        <EmptyState message="No bets match these filters." />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
      <table className="w-max min-w-full border-collapse text-left text-sm">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b border-slate-100 bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
              {hg.headers.map((h) => {
                const sticky = (h.column.columnDef.meta as { sticky?: boolean } | undefined)?.sticky === true;
                return (
                  <th
                    key={h.id}
                    scope="col"
                    className={`px-3 py-3 sm:px-4 ${sticky ? "sticky left-0 z-20 bg-slate-50/95 shadow-[1px_0_0_rgba(148,163,184,0.35)] dark:bg-slate-900/95 dark:shadow-[1px_0_0_rgba(51,65,85,0.6)]" : ""}`}
                  >
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="bg-white/80 transition-colors hover:bg-violet-50/40 dark:bg-transparent dark:hover:bg-slate-900/50"
            >
              {row.getVisibleCells().map((cell) => {
                const sticky = (cell.column.columnDef.meta as { sticky?: boolean } | undefined)?.sticky === true;
                return (
                  <td
                    key={cell.id}
                    className={`px-3 py-2.5 align-top sm:px-4 sm:py-3 ${sticky ? "sticky left-0 z-10 bg-white/95 shadow-[1px_0_0_rgba(148,163,184,0.35)] dark:bg-slate-950/95 dark:shadow-[1px_0_0_rgba(51,65,85,0.6)]" : ""}`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
