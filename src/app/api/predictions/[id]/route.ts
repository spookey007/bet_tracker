import { getCurrentUser } from "@/lib/auth/session";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { patchPredictionSchema } from "@/lib/validation/prediction-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  const { id } = await ctx.params;
  const body = await readJsonBody(req);
  const parsed = patchPredictionSchema.safeParse(body);
  if (!parsed.success) {
    return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
  }

  const existing = await prisma.prediction.findFirst({ where: { id, userId: user.id } });
  if (!existing) return failureJson(ErrorCode.PREDICTION_NOT_FOUND, "Prediction not found.");

  const updated = await prisma.prediction.update({
    where: { id },
    data: parsed.data,
  });

  return successJson({
    prediction: {
      id: updated.id,
      speaker: updated.speaker,
      statement: updated.statement,
      resolveBy: updated.resolveBy.toISOString(),
      location: updated.location,
      participantsNote: updated.participantsNote,
      resolved: updated.resolved,
      outcomeNote: updated.outcomeNote,
      createdAt: updated.createdAt.toISOString(),
    },
  });
}
