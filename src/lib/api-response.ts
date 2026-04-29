import { NextResponse } from "next/server";
import { errorHttpStatus, type ErrorCode } from "./error-codes";

export type ApiSuccess<T> = { success: true; data: T };

export type ApiFailure = {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    fields?: Record<string, string[] | undefined>;
  };
};

export function successJson<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true, data } satisfies ApiSuccess<T>, {
    status: 200,
    ...init,
  });
}

export function createdJson<T>(data: T) {
  return NextResponse.json({ success: true, data } satisfies ApiSuccess<T>, { status: 201 });
}

export function failureJson(code: ErrorCode, message: string, fields?: Record<string, string[] | undefined>) {
  const status = errorHttpStatus[code] ?? 500;
  const body: ApiFailure = {
    success: false,
    error: {
      code,
      message,
      ...(fields && Object.keys(fields).length > 0 ? { fields } : {}),
    },
  };
  return NextResponse.json(body, { status });
}
