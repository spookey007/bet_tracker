import { getCurrentUser } from "@/lib/auth/session";
import { failureJson, successJson } from "@/lib/api-response";
import { ErrorCode } from "@/lib/error-codes";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/read-json";
import { createPredictionSchema } from "@/lib/validation/prediction-schemas";
import { formatZodFieldErrors } from "@/lib/validation/auth-schemas";

export const runtime = "nodejs";

function serializePrediction(p: {
  id: string;
  speaker: string;
  statement: string;
  resolveBy: Date;
  location: string | null;
  participantsNote: string | null;
  resolved: boolean;
  outcomeNote: string | null;
  createdAt: Date;
}) {
  return {
    id: p.id,
    speaker: p.speaker,
    statement: p.statement,
    resolveBy: p.resolveBy.toISOString(),
    location: p.location,
    participantsNote: p.participantsNote,
    resolved: p.resolved,
    outcomeNote: p.outcomeNote,
    createdAt: p.createdAt.toISOString(),
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  const predictions = await prisma.prediction.findMany({
    where: { userId: user.id },
    orderBy: [{ resolved: "asc" }, { resolveBy: "asc" }],
    take: 200,
  });

  return successJson({ predictions: predictions.map(serializePrediction) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return failureJson(ErrorCode.UNAUTHORIZED, "Not signed in.");

  const body = await readJsonBody(req);
  const parsed = createPredictionSchema.safeParse(body);
  if (!parsed.success) {
    return failureJson(ErrorCode.VALIDATION_ERROR, "Invalid input.", formatZodFieldErrors(parsed.error));
  }

  const p = await prisma.prediction.create({
    data: {
      userId: user.id,
      speaker: parsed.data.speaker,
      statement: parsed.data.statement,
      resolveBy: parsed.data.resolveBy,
      location: parsed.data.location ?? null,
      participantsNote: parsed.data.participantsNote ?? null,
    },
  });

  return successJson({ prediction: serializePrediction(p) });
}
