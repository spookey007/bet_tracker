import { z } from "zod/v3";

const sportValues = ["FOOTBALL", "BASKETBALL", "BASEBALL", "OTHER"] as const;
const resultValues = ["PENDING", "WIN", "LOSS"] as const;
const betChannelValues = ["APP", "WEBSITE", "PHONE_CALL", "RETAIL", "OTHER"] as const;
const betEntryStyleValues = ["APP", "IN_PERSON"] as const;

const optionalUrl = z
  .union([z.string().url().max(500), z.literal("")])
  .optional()
  .transform((s) => (s === "" || s == null ? undefined : s));

export const createBetSchema = z.object({
  casinoId: z.string().min(1),
  bettorId: z
    .union([z.string().min(1), z.literal("")])
    .optional()
    .transform((s) => (s === "" || s == null ? undefined : s)),
  bettingAppId: z.union([z.string().min(1), z.literal("")]).optional().transform((s) => (s === "" ? undefined : s)),
  sport: z.enum(sportValues).default("OTHER"),
  entryStyle: z.enum(betEntryStyleValues).default("IN_PERSON"),
  description: z.string().min(1).max(2000),
  odds: z.string().min(1).max(64),
  amountStaked: z.coerce.number().positive().max(1e9),
  payout: z.coerce.number().nonnegative().max(1e9).optional(),
  result: z.enum(resultValues).default("PENDING"),
  profitLoss: z.coerce.number().min(-1e9).max(1e9).optional(),
  commissionAmount: z.coerce.number().min(-1e9).max(1e9).optional(),
  placedAt: z.coerce.date().optional(),
  placedVia: z.enum(betChannelValues).default("OTHER"),
  notes: z.string().max(2000).optional(),
});

export const patchBetSchema = z
  .object({
    result: z.enum(resultValues).optional(),
    profitLoss: z.coerce.number().min(-1e9).max(1e9).optional().nullable(),
    reconciled: z.boolean().optional(),
    placedVia: z.enum(betChannelValues).optional(),
    entryStyle: z.enum(betEntryStyleValues).optional(),
    payout: z.coerce.number().nonnegative().max(1e9).optional().nullable(),
    commissionAmount: z.coerce.number().min(-1e9).max(1e9).optional().nullable(),
    bettorId: z.union([z.string().min(1), z.literal(""), z.null()]).optional(),
    notes: z.string().max(2000).nullable().optional(),
    bettingAppId: z.union([z.string().min(1), z.literal(""), z.null()]).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: "At least one field is required" });

export const createCasinoSchema = z.object({
  name: z.string().min(1).max(120).trim(),
  websiteUrl: optionalUrl,
  notes: z.string().max(500).optional(),
});

export const createBettorSchema = z.object({
  label: z.string().min(1).max(32).trim(),
});

export const createBettingAppSchema = z.object({
  name: z.string().min(1).max(120).trim(),
});

export const walletDepositSchema = z.object({
  casinoId: z.string().min(1),
  amount: z.coerce.number().positive().max(1e9),
  note: z.string().max(500).optional(),
});
