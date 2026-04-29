import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, clearSessionCookie } from "@/lib/auth/session";
import { hashToken } from "@/lib/crypto-token";
import { cookies } from "next/headers";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";

export const runtime = "nodejs";

export async function POST() {
  try {
    const jar = await cookies();
    const raw = jar.get(SESSION_COOKIE)?.value;
    if (raw) {
      const tokenHash = hashToken(raw);
      await prisma.session.deleteMany({ where: { tokenHash } });
    }
    await clearSessionCookie();
    return successJson({ ok: true });
  } catch (err) {
    console.error(err);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
