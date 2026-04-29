"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import type { ApiEnvelope } from "@/types/api";
import type { ErrorCode } from "@/lib/error-codes";
import { ApiAlert } from "@/components/auth/ApiAlert";
import { buttonPrimaryClass } from "@/lib/form-styles";

function VerifyWithToken({ token }: { token: string }) {
  const [status, setStatus] = useState<"loading" | "ok" | "err">("loading");
  const [apiCode, setApiCode] = useState<ErrorCode | undefined>();
  const [apiMessage, setApiMessage] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const body = (await res.json()) as ApiEnvelope<{ verified: boolean }>;
      if (cancelled) return;
      if (!body.success) {
        setStatus("err");
        setApiCode(body.error.code);
        setApiMessage(body.error.message);
        return;
      }
      setStatus("ok");
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (status === "loading") {
    return <p className="text-sm text-slate-600 dark:text-slate-300">Verifying your email…</p>;
  }

  if (status === "ok") {
    return (
      <div className="space-y-4">
        <p className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-950 dark:border-violet-800 dark:bg-violet-950/65 dark:text-violet-50">
          Your email is verified. You can sign in now.
        </p>
        <Link href="/login?verified=1" className={buttonPrimaryClass}>
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ApiAlert code={apiCode} message={apiMessage} />
      <p className="text-center text-sm text-slate-600 dark:text-slate-300">
        <Link href="/signup" className="underline">
          Sign up again
        </Link>
        {" · "}
        <Link href="/login" className="underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  if (!token) {
    return (
      <p className="text-sm text-slate-600 dark:text-slate-300">
        No token in URL. Open the link from your email, or{" "}
        <Link href="/signup" className="underline">
          sign up
        </Link>
        .
      </p>
    );
  }

  return <VerifyWithToken token={token} />;
}

export default function VerifyEmailPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Email verification</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Confirming your address…</p>
      <div className="mt-8">
        <Suspense fallback={<p className="text-sm text-slate-600 dark:text-slate-400">Loading…</p>}>
          <VerifyContent />
        </Suspense>
      </div>
    </div>
  );
}
