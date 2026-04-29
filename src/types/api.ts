import type { ErrorCode } from "@/lib/error-codes";

export type ApiSuccess<T> = { success: true; data: T };

export type ApiFailureBody = {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    fields?: Record<string, string[] | undefined>;
  };
};

export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailureBody;
