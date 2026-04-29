"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState, Suspense } from "react";
import { resetPasswordSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import type { ApiEnvelope } from "@/types/api";
import type { ErrorCode } from "@/lib/error-codes";
import { FieldError } from "@/components/auth/FieldError";
import { ApiAlert } from "@/components/auth/ApiAlert";
import { buttonPrimaryClass, inputClass, labelClass } from "@/lib/form-styles";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [apiCode, setApiCode] = useState<ErrorCode | undefined>();
  const [apiMessage, setApiMessage] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setFieldErrors({});
      setApiCode(undefined);
      setApiMessage(undefined);

      const parsed = resetPasswordSchema.safeParse({ token, password });
      if (!parsed.success) {
        setFieldErrors(formatZodFieldErrors(parsed.error));
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        const body = (await res.json()) as ApiEnvelope<{ message: string }>;

        if (!body.success) {
          setApiCode(body.error.code);
          setApiMessage(body.error.message);
          if (body.error.fields) {
            setFieldErrors(body.error.fields as Record<string, string[]>);
          }
          return;
        }

        router.push("/login?reset=1");
      } finally {
        setLoading(false);
      }
    },
    [token, password, router],
  );

  if (!token) {
    return (
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Missing reset token. Open the link from your email, or{" "}
        <Link href="/forgot-password" className="underline">
          request a new reset
        </Link>
        .
      </p>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">New password</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Choose a strong password for your account.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <ApiAlert code={apiCode} message={apiMessage} />

        <div>
          <label htmlFor="password" className={labelClass}>
            New password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
            className={inputClass}
            required
          />
          <FieldError message={fieldErrors.password?.[0]} />
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            At least 8 characters with upper, lower, and a number.
          </p>
        </div>

        <button type="submit" disabled={loading} className={buttonPrimaryClass}>
          {loading ? "Saving…" : "Update password"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
        <Link href="/login" className="font-medium text-slate-900 underline dark:text-slate-100">
          Back to sign in
        </Link>
      </p>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-600 dark:text-slate-400">Loading…</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
