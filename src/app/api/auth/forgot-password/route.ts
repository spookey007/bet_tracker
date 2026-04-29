import { forgotPasswordSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import { readJsonBody } from "@/lib/read-json";
import { ErrorCode } from "@/lib/error-codes";
import { failureJson, successJson } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/email-normalize";
import { createRawToken, hashToken } from "@/lib/crypto-token";
import { sendPasswordResetEmail } from "@/lib/mail/resend";
import { ApiError } from "@/lib/api-error";

export const runtime = "nodejs";

const RESET_HOURS = 1;

export async function POST(req: Request) {
  const generic = { message: "If an account exists for that email, you will receive reset instructions." };

  try {
    const body = await readJsonBody(req);
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const email = normalizeEmail(parsed.data.email);
    const user = await prisma.user.findUnique({ where: { email } });

    if (user?.emailVerifiedAt) {
      const rawToken = createRawToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + RESET_HOURS * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
        prisma.passwordResetToken.create({
          data: { userId: user.id, tokenHash, expiresAt },
        }),
      ]);

      try {
        await sendPasswordResetEmail(email, rawToken);
      } catch (e) {
        console.error("Password reset email failed:", e);
      }
    }

    return successJson(generic);
  } catch (err) {
    if (err instanceof ApiError) {
      return failureJson(err.code, err.message, err.fields);
    }
    console.error(err);
    return successJson(generic);
  }
}
