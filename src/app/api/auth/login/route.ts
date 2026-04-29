import bcrypt from "bcryptjs";
import type { NextRequest } from "next/server";
import { loginSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import { readJsonBody } from "@/lib/read-json";
import { ApiError } from "@/lib/api-error";
import { ErrorCode } from "@/lib/error-codes";
import { failureJson, successJson } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/email-normalize";
import { createSessionCookie } from "@/lib/auth/session";
import { sendLoginNotificationEmail } from "@/lib/mail/resend";
import { rateLimitLogin, resetLoginRateLimit } from "@/lib/rate-limit-login";
import { getRequestIp } from "@/lib/request-ip";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const ip = getRequestIp(req);
  try {
    rateLimitLogin(`login:${ip}`);

    const body = await readJsonBody(req);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const email = normalizeEmail(parsed.data.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return failureJson(ErrorCode.INVALID_CREDENTIALS, "Invalid email or password.");
    }

    const match = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!match) {
      return failureJson(ErrorCode.INVALID_CREDENTIALS, "Invalid email or password.");
    }

    if (!user.emailVerifiedAt) {
      return failureJson(
        ErrorCode.EMAIL_NOT_VERIFIED,
        "Verify your email before signing in. Check your inbox or sign up again to resend.",
      );
    }

    await createSessionCookie(user.id);
    resetLoginRateLimit(`login:${ip}`);

    try {
      await sendLoginNotificationEmail(user.email, {
        ip,
        whenIso: new Date().toISOString(),
      });
    } catch (e) {
      console.error("Login notification email failed:", e);
    }

    return successJson({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
      },
    });
  } catch (err) {
    if (err instanceof ApiError) {
      return failureJson(err.code, err.message, err.fields);
    }
    console.error(err);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
