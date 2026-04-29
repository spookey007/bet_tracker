import { getCurrentUser } from "@/lib/auth/session";
import { ensureDefaultCatalog } from "@/lib/bets/ensure-catalog";
import { serializeBettingApp } from "@/lib/bets/serialize";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { createBettingAppSchema } from "@/lib/validation/bet-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  await ensureDefaultCatalog(user.id);

  const apps = await prisma.bettingApp.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
  });

  return successJson({ bettingApps: apps.map(serializeBettingApp) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  try {
    const body = await readJsonBody(req);
    const parsed = createBettingAppSchema.safeParse(body);
    if (!parsed.success) {
      return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
    }

    const app = await prisma.bettingApp.create({
      data: { userId: user.id, name: parsed.data.name },
    });

    return successJson({ bettingApp: serializeBettingApp(app) });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2002") {
      return failureJson(ErrorCode.CONFLICT, "An app with that name already exists.");
    }
    console.error(e);
    return failureJson(ErrorCode.INTERNAL_ERROR, "Something went wrong.");
  }
}
