import { z } from "zod/v3";

export const createPredictionSchema = z.object({
  speaker: z.string().min(1).max(120),
  statement: z.string().min(1).max(4000),
  resolveBy: z.coerce.date(),
  location: z.string().max(500).optional(),
  participantsNote: z.string().max(2000).optional(),
});

export const patchPredictionSchema = z
  .object({
    resolved: z.boolean().optional(),
    outcomeNote: z.string().max(4000).optional().nullable(),
    statement: z.string().min(1).max(4000).optional(),
    resolveBy: z.coerce.date().optional(),
    location: z.string().max(500).optional().nullable(),
    participantsNote: z.string().max(2000).optional().nullable(),
    speaker: z.string().min(1).max(120).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: "At least one field is required" });
