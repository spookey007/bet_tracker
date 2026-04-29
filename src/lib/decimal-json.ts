import type { Prisma } from "@/generated/prisma/client";

export function decToString(v: Prisma.Decimal | null | undefined): string | null {
  if (v == null) return null;
  return v.toFixed(2);
}
