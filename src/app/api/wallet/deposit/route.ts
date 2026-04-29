import { Prisma } from "@/generated/prisma/client";
import { WalletLineType } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/session";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { walletDepositSchema } from "@/lib/validation/bet-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  const body = await readJsonBody(req);
  const parsed = walletDepositSchema.safeParse(body);
  if (!parsed.success) {
    return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
  }

  const casino = await prisma.casino.findFirst({
    where: { id: parsed.data.casinoId, userId: user.id },
  });
  if (!casino) return failureJson(ErrorCode.CASINO_NOT_FOUND, "Casino not found.");

  const amount = new Prisma.Decimal(String(parsed.data.amount));
  await prisma.walletLedgerLine.create({
    data: {
      userId: user.id,
      casinoId: casino.id,
      type: WalletLineType.DEPOSIT,
      amount,
      note: parsed.data.note ?? "Deposit",
    },
  });

  const sum = await prisma.walletLedgerLine.aggregate({
    where: { userId: user.id, casinoId: casino.id },
    _sum: { amount: true },
  });

  return successJson({
    casinoId: casino.id,
    balance: sum._sum.amount?.toFixed(2) ?? "0.00",
  });
}
