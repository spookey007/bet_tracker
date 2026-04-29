import { getCurrentUser } from "@/lib/auth/session";
import { ensureDefaultCatalog } from "@/lib/bets/ensure-catalog";
import { serializeCasino } from "@/lib/bets/serialize";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { createCasinoSchema } from "@/lib/validation/bet-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";
export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  await ensureDefaultCatalog(user.id);

  const casinos = await prisma.casino.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
  });

  const sums = await prisma.walletLedgerLine.groupBy({
    by: ["casinoId"],
    where: { userId: user.id },
    _sum: { amount: true },
  });
  const balanceByCasino = new Map(
    sums.map((s) => [s.casinoId, s._sum.amount?.toFixed(2) ?? "0.00"]),
  );

  return successJson({
    casinos: casinos.map((c) =>
      serializeCasino({ ...c, balance: balanceByCasino.get(c.id) ?? "0.00" }),
    ),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  try {
    const body = await readJsonBody(req);
    const parsed = createCasinoSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const casino = await prisma.casino.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        websiteUrl: parsed.data.websiteUrl ?? null,
        notes: parsed.data.notes ?? null,
      },
    });

    return successJson({ casino: serializeCasino({ ...casino, balance: "0.00" }) });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2002") {
      return failureJson(ErrorCode.CONFLICT, "A casino with that name already exists.");
    }
    console.error(e);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
