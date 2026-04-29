"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type HTMLMotionProps } from "framer-motion";
import { X } from "lucide-react";

const easeOut = [0.16, 1, 0.3, 1] as const;
const modalEase = [0.22, 1, 0.36, 1] as const;

type CardProps = HTMLMotionProps<"div"> & {
  children: ReactNode;
  glass?: boolean;
  hover?: boolean;
  padding?: "sm" | "md" | "lg";
};

const padClass = { sm: "p-3", md: "p-4", lg: "p-5" };

export function Card({
  children,
  className = "",
  glass = true,
  hover = false,
  padding = "lg",
  ...props
}: CardProps) {
  return (
    <motion.div
      whileHover={hover ? { scale: 1.012, y: -1 } : undefined}
      transition={{ duration: 0.22, ease: easeOut }}
      className={`rounded-xl ${padClass[padding]} ${
        glass
          ? `brand-card${hover ? " transition-shadow hover:shadow-[0_16px_40px_-20px_rgba(79,70,229,0.22)] dark:hover:shadow-[0_20px_48px_-18px_rgba(0,0,0,0.55)]" : ""}`
          : "border border-slate-200/90 bg-white shadow-sm dark:border-slate-600/80 dark:bg-slate-900/90"
      } ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

const skeletonBar = "rounded-md bg-slate-200/90 dark:bg-slate-700/80 animate-pulse";

type StatCardProps = {
  label: string;
  value: string;
  sub?: string;
  subTone?: "static" | "dynamic";
  icon: React.ComponentType<{ className?: string }>;
  iconClass?: string;
  index?: number;
  valuesReady?: boolean;
  compact?: boolean;
};

export function StatCard({
  label,
  value,
  sub,
  subTone = "static",
  icon: Icon,
  iconClass = "text-violet-600 dark:text-violet-400",
  index = 0,
  valuesReady = true,
  compact = false,
}: StatCardProps) {
  const pad = compact ? "p-2.5 sm:p-3" : "p-4 sm:p-5 md:p-5";
  const iconSz = compact ? "h-3.5 w-3.5" : "h-4 w-4";
  const labelCls = compact
    ? "text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
    : "text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300";
  const valueCls = compact
    ? "text-base font-bold tabular-nums text-slate-900 dark:text-slate-50 sm:text-lg"
    : "text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50 sm:text-2xl";
  const subCls = compact ? "mt-0.5 text-[11px] text-slate-600 dark:text-slate-400" : "mt-1 text-xs text-slate-600 dark:text-slate-400";
  const minH = compact ? "min-h-[1.35rem] sm:min-h-[1.5rem]" : "min-h-[1.75rem] sm:min-h-[2rem]";
  const skH = compact ? "h-5 w-[3.75rem] sm:h-6 sm:w-[4.25rem]" : "h-7 w-[4.5rem] sm:h-8 sm:w-[5.5rem]";
  const skSub = compact ? "mt-1.5 h-2.5 w-28" : "mt-2 h-3 w-36";

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: easeOut, delay: Math.min(index, 3) * 0.02 }}
      whileHover={{ scale: compact ? 1.015 : 1.02 }}
      className={`brand-card rounded-xl ${pad}`}
    >
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Icon className={`${iconSz} shrink-0 ${iconClass}`} aria-hidden />
        <p className={`min-w-0 truncate ${labelCls}`}>{label}</p>
      </div>
      <div className={`mt-1.5 sm:mt-2 ${minH}`}>
        {valuesReady ? (
          <p className={valueCls}>{value}</p>
        ) : (
          <span className={`inline-block ${skH} ${skeletonBar}`} aria-hidden />
        )}
      </div>
      {!valuesReady && subTone === "dynamic" ? (
        <span className={`inline-block ${skSub} max-w-full ${skeletonBar}`} aria-hidden />
      ) : sub ? (
        <p className={subCls}>{sub}</p>
      ) : null}
    </motion.div>
  );
}

export function EmptyState({ message, sub }: { message: string; sub?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, filter: "blur(6px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.4, ease: easeOut }}
      className="rounded-xl border-2 border-dashed border-violet-200/80 bg-violet-50/40 p-8 text-center dark:border-violet-800/50 dark:bg-violet-950/20 sm:p-10"
    >
      <p className="font-medium text-slate-600 dark:text-slate-300">{message}</p>
      {sub ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{sub}</p> : null}
    </motion.div>
  );
}

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "md" | "lg";
};

export function Modal({ open, onClose, title, description, children, size = "md" }: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const id = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  const maxW = size === "lg" ? "max-w-2xl" : "max-w-lg";

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-4" role="presentation">
          <motion.button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descId : undefined}
            className={`relative z-[1] flex max-h-[min(92dvh,920px)] w-full ${maxW} flex-col rounded-t-2xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-700/90 dark:bg-slate-950 sm:max-h-[min(88vh,900px)] sm:rounded-2xl`}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.32, ease: modalEase }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-4 pb-3 pt-4 dark:border-slate-800 sm:px-5 sm:pt-5">
              <div className="min-w-0">
                <h2 id={titleId} className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  {title}
                </h2>
                {description ? (
                  <p id={descId} className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-5 sm:pb-5">
              {children}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
