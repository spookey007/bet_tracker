import { forgotPasswordSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import { readJsonBody } from "@/lib/read-json";
import { ApiError } from "@/lib/api-error";
import { ErrorCode } from "@/lib/error-codes";
import { failureJson, successJson } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/email-normalize";
import { createRawToken, hashToken } from "@/lib/crypto-token";
import { sendSignupVerificationEmail } from "@/lib/mail/resend";

export const runtime = "nodejs";

const VERIFY_HOURS = 24;

export async function POST(req: Request) {
  try {
    const body = await readJsonBody(req);
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const email = normalizeEmail(parsed.data.email);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.emailVerifiedAt) {
      return successJson({
        message: "If the account exists and is unverified, a new email was sent.",
      });
    }

    const rawToken = createRawToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + VERIFY_HOURS * 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.emailVerificationToken.deleteMany({ where: { email } }),
      prisma.emailVerificationToken.create({
        data: { email, tokenHash, expiresAt },
      }),
    ]);

    await sendSignupVerificationEmail(email, rawToken);

    return successJson({ message: "Verification email sent." });
  } catch (err) {
    if (err instanceof ApiError) {
      return failureJson(err.code, err.message, err.fields);
    }
    console.error(err);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
