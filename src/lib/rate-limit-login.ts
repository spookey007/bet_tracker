import { ApiError } from "./api-error";
import { ErrorCode } from "./error-codes";

type Bucket = { count: number; resetAt: number };

const store = new Map<string, Bucket>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 25;

export function rateLimitLogin(key: string) {
  const now = Date.now();
  let b = store.get(key);
  if (!b || now > b.resetAt) {
    b = { count: 0, resetAt: now + WINDOW_MS };
    store.set(key, b);
  }
  b.count += 1;
  if (b.count > MAX_ATTEMPTS) {
    throw new ApiError(ErrorCode.RATE_LIMITED, "Too many login attempts. Try again later.");
  }
}

export function resetLoginRateLimit(key: string) {
  store.delete(key);
}
