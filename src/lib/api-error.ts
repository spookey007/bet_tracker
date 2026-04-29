import type { ErrorCode } from "./error-codes";

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly fields?: Record<string, string[] | undefined>;

  constructor(code: ErrorCode, message: string, fields?: Record<string, string[] | undefined>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.fields = fields;
  }
}
