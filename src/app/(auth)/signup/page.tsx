"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { signupSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import type { ApiEnvelope } from "@/types/api";
import type { ErrorCode } from "@/lib/error-codes";
import { FieldError } from "@/components/auth/FieldError";
import { ApiAlert } from "@/components/auth/ApiAlert";
import { buttonPrimaryClass, inputClass, labelClass } from "@/lib/form-styles";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [apiCode, setApiCode] = useState<ErrorCode | undefined>();
  const [apiMessage, setApiMessage] = useState<string | undefined>();
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setFieldErrors({});
      setApiCode(undefined);
      setApiMessage(undefined);
      setDoneMessage(null);

      const parsed = signupSchema.safeParse({
        email,
        password,
        name: name.trim() || undefined,
      });
      if (!parsed.success) {
        setFieldErrors(formatZodFieldErrors(parsed.error));
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        const body = (await res.json()) as ApiEnvelope<{ message: string; resent?: boolean }>;

        if (!body.success) {
          setApiCode(body.error.code);
          setApiMessage(body.error.message);
          if (body.error.fields) {
            setFieldErrors(body.error.fields as Record<string, string[]>);
          }
          return;
        }

        setDoneMessage(body.data.message);
      } finally {
        setLoading(false);
      }
    },
    [email, password, name],
  );

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Create account</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        We will email you a link to verify your address before you can sign in.
      </p>

      {doneMessage && (
        <p className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-950 dark:border-violet-800 dark:bg-violet-950/65 dark:text-violet-50">
          {doneMessage}
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <ApiAlert code={apiCode} message={apiMessage} />

        <div>
          <label htmlFor="name" className={labelClass}>
            Name <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(ev) => setName(ev.target.value)}
            className={inputClass}
          />
          <FieldError message={fieldErrors.name?.[0]} />
        </div>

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
          {loading ? "Creating…" : "Sign up"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-slate-900 underline dark:text-slate-100">
          Sign in
        </Link>
      </p>
    </>
  );
}
