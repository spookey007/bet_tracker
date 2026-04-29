"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileBarChart, LayoutDashboard, Menu, Sparkles, TicketPercent, X } from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard, end: true },
  { href: "/bets", label: "Bet log", icon: TicketPercent, end: false },
  { href: "/betting-with-people", label: "Mark My Word", icon: Sparkles, end: false },
  { href: "/reports", label: "Reports", icon: FileBarChart, end: false },
] as const;

const easeNav = [0.22, 1, 0.36, 1] as const;

const drawerVariants = {
  closed: { x: "-100%", transition: { duration: 0.22, ease: [0.4, 0, 1, 1] as const } },
  open: { x: 0, transition: { duration: 0.3, ease: easeNav } },
};

export function AppShell({
  children,
  email,
  name,
}: {
  children: React.ReactNode;
  email: string;
  name: string | null;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setDrawerOpen(false), 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    window.location.href = "/login";
  }, []);

  const NavLinks = (
    <nav className="flex flex-1 flex-col gap-0.5" aria-label="Main">
      {nav.map(({ href, label, icon: Icon, end }) => {
        const active = end ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setDrawerOpen(false)}
            className={`relative flex items-center gap-3 rounded-lg py-2.5 pl-3 pr-3 text-sm font-medium transition-colors duration-200 ${
              active
                ? "border-l-[3px] border-violet-600 bg-violet-100/90 text-violet-950 dark:border-violet-400 dark:bg-violet-950/70 dark:text-white"
                : "border-l-[3px] border-transparent text-slate-700 hover:bg-slate-200/70 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`h-5 w-5 shrink-0 ${active ? "text-violet-700 dark:text-violet-200" : "text-slate-500 dark:text-slate-400"}`}
                aria-hidden
              />
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );

  const Brand = (
    <div className="flex items-center gap-3 px-1 pb-4 pt-0">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.38, ease: easeNav }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-lg shadow-violet-900/30"
      >
        <TicketPercent className="h-5 w-5" aria-hidden />
      </motion.div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">Bet tracker</p>
        <p className="truncate text-[11px] text-slate-600 dark:text-slate-300">Log & predictions</p>
      </div>
    </div>
  );

  const Footer = (
    <div className="mt-auto border-t border-[var(--sidebar-border)] pt-4">
      <p className="mb-1 truncate px-1 text-[11px] font-medium text-slate-700 dark:text-slate-200">{name || "Account"}</p>
      <p className="mb-3 truncate px-1 text-[11px] text-slate-600 dark:text-slate-300">{email}</p>
      <motion.button
        type="button"
        onClick={() => void signOut()}
        whileHover={{ x: 3 }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.18 }}
        className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-200"
      >
        Sign out
      </motion.button>
    </div>
  );

  return (
    <div className="min-h-full md:flex">
      {drawerOpen ? (
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[2px] md:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden
        />
      ) : null}

      <AnimatePresence>
        {drawerOpen ? (
          <motion.aside
            key="drawer"
            variants={drawerVariants}
            initial="closed"
            animate="open"
            exit="closed"
            className="fixed bottom-0 left-0 top-0 z-50 flex w-[min(19rem,90vw)] flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-surface)] p-4 shadow-[var(--sidebar-shadow)] md:hidden"
          >
            <div className="mb-2 flex justify-end">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-200/80 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>
            {Brand}
            <div className="flex min-h-0 flex-1 flex-col gap-2">{NavLinks}</div>
            {Footer}
          </motion.aside>
        ) : null}
      </AnimatePresence>

      <aside className="hidden w-64 shrink-0 border-r border-[var(--sidebar-border)] bg-[var(--sidebar-surface)] md:block">
        <div className="flex min-h-screen flex-col p-4">
          {Brand}
          {NavLinks}
          {Footer}
        </div>
      </aside>

      <div className="flex min-h-full flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--sidebar-border)] bg-[var(--sidebar-surface)]/95 px-3 py-3 backdrop-blur-sm md:hidden">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            className="rounded-lg p-2 text-slate-800 hover:bg-slate-200/80 dark:text-slate-100 dark:hover:bg-slate-800"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu className="h-6 w-6" />
            <span className="sr-only">Open menu</span>
          </motion.button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">Bet tracker</p>
            <p className="truncate text-[11px] text-slate-600 dark:text-slate-300">Signed in</p>
          </div>
        </header>

        <main className="relative flex-1">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-5 md:px-8 md:py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                initial={{ opacity: 0, x: 20, filter: "blur(8px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: -14, filter: "blur(6px)" }}
                transition={{ duration: 0.32, ease: easeNav }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
