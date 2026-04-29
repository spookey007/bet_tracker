import { getCurrentUser } from "@/lib/auth/session";
import { ensureDefaultCatalog } from "@/lib/bets/ensure-catalog";
import { serializeBettor } from "@/lib/bets/serialize";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { createBettorSchema } from "@/lib/validation/bet-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  await ensureDefaultCatalog(user.id);

  const bettors = await prisma.bettor.findMany({
    where: { userId: user.id },
    orderBy: { label: "asc" },
  });

  return successJson({ bettors: bettors.map(serializeBettor) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  try {
    const body = await readJsonBody(req);
    const parsed = createBettorSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const bettor = await prisma.bettor.create({
      data: { userId: user.id, label: parsed.data.label },
    });

    return successJson({ bettor: serializeBettor(bettor) });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2002") {
      return failureJson(ErrorCode.CONFLICT, "A bettor with that label already exists.");
    }
    console.error(e);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
