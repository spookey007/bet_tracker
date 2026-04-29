import bcrypt from "bcryptjs";
import { signupSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import { readJsonBody } from "@/lib/read-json";
import { ApiError } from "@/lib/api-error";
import { ErrorCode } from "@/lib/error-codes";
import { createdJson, failureJson } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/email-normalize";
import { createRawToken, hashToken } from "@/lib/crypto-token";
import { sendSignupVerificationEmail } from "@/lib/mail/resend";
import { ZodError } from "zod/v3";

export const runtime = "nodejs";

const VERIFY_HOURS = 24;

export async function POST(req: Request) {
  try {
    const body = await readJsonBody(req);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const email = normalizeEmail(parsed.data.email);
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const name = parsed.data.name?.trim() || null;
    const rawToken = createRawToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + VERIFY_HOURS * 60 * 60 * 1000);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing?.emailVerifiedAt) {
      return failureJson(ErrorCode.EMAIL_IN_USE, "An account with this email already exists.");
    }

    let userId: string;
    let createdNew = false;

    if (existing) {
      userId = existing.id;
      await prisma.$transaction([
        prisma.user.update({
          where: { id: existing.id },
          data: { passwordHash, name },
        }),
        prisma.emailVerificationToken.deleteMany({ where: { email } }),
        prisma.emailVerificationToken.create({
          data: { email, tokenHash, expiresAt },
        }),
      ]);
    } else {
      createdNew = true;
      const created = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email, passwordHash, name },
        });
        await tx.emailVerificationToken.create({
          data: { email, tokenHash, expiresAt },
        });
        return user;
      });
      userId = created.id;
    }

    try {
      await sendSignupVerificationEmail(email, rawToken);
    } catch (err) {
      if (createdNew) {
        await prisma.user.delete({ where: { id: userId } }).catch(() => {});
      }
      if (err instanceof ApiError) {
        return failureJson(err.code, err.message, err.fields);
      }
      if (err instanceof ZodError) {
        return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(err));
      }
      console.error(err);
      return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
    }

    return createdJson({
      message: "Check your email to verify your account.",
      email,
      resent: !createdNew,
    });
  } catch (err) {
    if (err instanceof ApiError) {
      return failureJson(err.code, err.message, err.fields);
    }
    console.error(err);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
