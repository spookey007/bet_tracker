import bcrypt from "bcryptjs";
import { resetPasswordSchema, formatZodFieldErrors } from "@/lib/validation/auth-schemas";
import { readJsonBody } from "@/lib/read-json";
import { ApiError } from "@/lib/api-error";
import { ErrorCode } from "@/lib/error-codes";
import { failureJson, successJson } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/crypto-token";
import { invalidateUserSessions } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await readJsonBody(req);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const tokenHash = hashToken(parsed.data.token);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record) {
      return failureJson(ErrorCode.INVALID_OR_EXPIRED_TOKEN, "Invalid or expired reset link.");
    }

    if (record.expiresAt < new Date()) {
      await prisma.passwordResetToken.delete({ where: { id: record.id } }).catch(() => {});
      return failureJson(ErrorCode.TOKEN_EXPIRED, "This reset link has expired. Request a new one.");
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } }),
    ]);

    await invalidateUserSessions(record.userId);

    return successJson({ message: "Password updated. Sign in with your new password." });
  } catch (err) {
    if (err instanceof ApiError) {
      return failureJson(err.code, err.message, err.fields);
    }
    console.error(err);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
