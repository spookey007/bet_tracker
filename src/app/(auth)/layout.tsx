export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col items-center justify-center px-4 py-10 sm:py-16">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12] dark:opacity-[0.2]"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 20% 0%, rgba(99,102,241,0.35), transparent 50%), radial-gradient(ellipse 70% 50% at 100% 100%, rgba(56,189,248,0.2), transparent 45%)",
        }}
        aria-hidden
      />
      <div className="relative w-full max-w-md rounded-xl border border-slate-200/95 bg-white p-6 shadow-[0_20px_50px_-24px_rgba(79,70,229,0.2)] dark:border-slate-600/80 dark:bg-slate-900 dark:shadow-black/50 sm:p-8">
        {children}
      </div>
    </div>
  );
}
