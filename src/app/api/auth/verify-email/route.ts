import { NextRequest, NextResponse } from "next/server";
import { verifyEmailBodySchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import { readJsonBody } from "@/lib/read-json";
import { ApiError } from "@/lib/api-error";
import { ErrorCode } from "@/lib/error-codes";
import { failureJson, successJson } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/crypto-token";
import { normalizeEmail } from "@/lib/email-normalize";

export const runtime = "nodejs";

const appBase = () => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";

/** Magic link from email (GET). */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token?.trim()) {
    return NextResponse.redirect(new URL("/login?error=missing_token", appBase()));
  }

  const result = await verifyToken(token);
  if (!result.ok) {
    return NextResponse.redirect(new URL(`/login?error=${result.code}`, appBase()));
  }

  return NextResponse.redirect(new URL("/login?verified=1", appBase()));
}

/** JSON verification (POST) for SPA flows. */
export async function POST(req: Request) {
  try {
    const body = await readJsonBody(req);
    const parsed = verifyEmailBodySchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const result = await verifyToken(parsed.data.token);
    if (!result.ok) {
      return failureJson(
        result.code === "TOKEN_EXPIRED" ? ErrorCode.TOKEN_EXPIRED : ErrorCode.INVALID_OR_EXPIRED_TOKEN,
        result.message,
      );
    }

    return successJson({ verified: true });
  } catch (err) {
    if (err instanceof ApiError) {
      return failureJson(err.code, err.message, err.fields);
    }
    console.error(err);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}

async function verifyToken(raw: string): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const tokenHash = hashToken(raw);
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
  });

  if (!record) {
    return { ok: false, code: "invalid_token", message: "Invalid or unknown verification link." };
  }

  if (record.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: record.id } }).catch(() => {});
    return { ok: false, code: "TOKEN_EXPIRED", message: "This verification link has expired." };
  }

  const email = normalizeEmail(record.email);
  await prisma.$transaction([
    prisma.user.updateMany({
      where: { email, emailVerifiedAt: null },
      data: { emailVerifiedAt: new Date() },
    }),
    prisma.emailVerificationToken.delete({ where: { id: record.id } }),
  ]);

  const updated = await prisma.user.findUnique({ where: { email } });
  if (!updated?.emailVerifiedAt) {
    return { ok: false, code: "invalid_token", message: "No pending account found for this link." };
  }

  return { ok: true };
}
