import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { DashboardIntro } from "./dashboard-intro";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">Home</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
          Signed in as{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">{user.email}</span>
          {user.name ? ` (${user.name})` : ""}.
        </p>
      </div>

      <DashboardIntro />

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/bets"
          className="brand-card group rounded-xl border border-transparent p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200/80 hover:shadow-lg hover:shadow-violet-500/10 dark:hover:border-violet-800/50 dark:hover:shadow-violet-950/20"
        >
          <p className="text-sm font-bold text-slate-900 dark:text-slate-50">Sports bet log</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Casinos, bettors, odds, balances, P/L, and reconciliation — optimized for desktop and mobile.
          </p>
          <span className="mt-4 inline-flex text-sm font-semibold text-violet-700 transition-colors group-hover:text-violet-600 dark:text-violet-300 dark:group-hover:text-violet-200">
            Open bet log →
          </span>
        </Link>
        <Link
          href="/betting-with-people"
          className="brand-card group rounded-xl border border-transparent p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200/80 hover:shadow-lg hover:shadow-violet-500/10 dark:hover:border-violet-800/50 dark:hover:shadow-violet-950/20"
        >
          <p className="text-sm font-bold text-slate-900 dark:text-slate-50">Mark My Word</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Social predictions — who said what and when to check back. Separate from the bet spreadsheet.
          </p>
          <span className="mt-4 inline-flex text-sm font-semibold text-violet-700 transition-colors group-hover:text-violet-600 dark:text-violet-300 dark:group-hover:text-violet-200">
            Open predictions →
          </span>
        </Link>
      </div>

      <p className="text-sm text-slate-600 dark:text-slate-400">
        <Link
          href="/"
          className="font-medium text-violet-700 underline decoration-violet-500/35 underline-offset-2 dark:text-violet-300"
        >
          Public home
        </Link>
      </p>
    </div>
  );
}
