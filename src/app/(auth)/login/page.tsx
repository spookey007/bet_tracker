"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCallback, useMemo, useState, Suspense } from "react";
import { loginSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import type { ApiEnvelope } from "@/types/api";
import type { ErrorCode } from "@/lib/error-codes";
import { FieldError } from "@/components/auth/FieldError";
import { ApiAlert } from "@/components/auth/ApiAlert";
import { buttonPrimaryClass, inputClass, labelClass } from "@/lib/form-styles";

function ResendVerification({ email, onSent }: { email: string; onSent: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy || !email}
      className="w-full text-center text-sm font-medium text-slate-700 underline dark:text-slate-200"
      onClick={async () => {
        setBusy(true);
        try {
          const res = await fetch("/api/auth/resend-verification", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          const body = (await res.json()) as ApiEnvelope<{ message: string }>;
          if (body.success) onSent(body.data.message);
          else onSent(body.error.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Sending…" : "Resend verification email"}
    </button>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = useMemo(() => searchParams.get("next") || "/dashboard", [searchParams]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [apiCode, setApiCode] = useState<ErrorCode | undefined>();
  const [apiMessage, setApiMessage] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const verified = searchParams.get("verified") === "1";
  const resetOk = searchParams.get("reset") === "1";
  const qpError = searchParams.get("error");

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setFieldErrors({});
      setApiCode(undefined);
      setApiMessage(undefined);

      const parsed = loginSchema.safeParse({ email, password });
      if (!parsed.success) {
        setFieldErrors(formatZodFieldErrors(parsed.error));
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        const body = (await res.json()) as ApiEnvelope<{ user: unknown }>;

        if (!body.success) {
          setApiCode(body.error.code);
          setApiMessage(body.error.message);
          if (body.error.fields) {
            setFieldErrors(body.error.fields as Record<string, string[]>);
          }
          return;
        }

        router.push(nextPath);
        router.refresh();
      } finally {
        setLoading(false);
      }
    },
    [email, password, nextPath, router],
  );

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Sign in</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Bet tracker — use the account you verified by email.
      </p>

      {verified && (
        <p className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-950 dark:border-violet-800 dark:bg-violet-950/65 dark:text-violet-50">
          Email verified. You can sign in now.
        </p>
      )}

      {resetOk && (
        <p className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-950 dark:border-violet-800 dark:bg-violet-950/65 dark:text-violet-50">
          Password updated. Sign in with your new password.
        </p>
      )}

      {qpError && !verified && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          {qpError === "TOKEN_EXPIRED"
            ? "That verification link has expired."
            : qpError === "missing_token"
              ? "Missing verification token."
              : "That verification link is invalid."}
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <ApiAlert code={apiCode} message={apiMessage} />

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            className={inputClass}
            required
          />
          <FieldError message={fieldErrors.email?.[0]} />
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
            className={inputClass}
            required
          />
          <FieldError message={fieldErrors.password?.[0]} />
        </div>

        <button type="submit" disabled={loading} className={buttonPrimaryClass}>
          {loading ? "Signing in…" : "Sign in"}
        </button>

        {apiCode === "EMAIL_NOT_VERIFIED" && (
          <ResendVerification email={email} onSent={(msg) => setApiMessage(msg)} />
        )}
      </form>

      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
        <Link href="/forgot-password" className="font-medium text-slate-900 underline dark:text-slate-100">
          Forgot password?
        </Link>
        {" · "}
        <Link href="/signup" className="font-medium text-slate-900 underline dark:text-slate-100">
          Create account
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-600 dark:text-slate-400">Loading…</p>}>
      <LoginForm />
    </Suspense>
  );
}
