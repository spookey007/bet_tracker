import type { ErrorCode } from "@/lib/error-codes";

type Props = {
  code?: ErrorCode;
  message?: string;
};

export function ApiAlert({ code, message }: Props) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
    >
      {code && <span className="mr-2 font-mono text-xs opacity-70">{code}</span>}
      {message}
    </div>
  );
}
