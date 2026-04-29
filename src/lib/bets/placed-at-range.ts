import type { Prisma } from "@/generated/prisma/client";

/** Parse `YYYY-MM-DD` as local calendar date (matches `<input type="date">`). */
function parseYmdLocal(ymd: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const x = new Date(y, mo, d);
  if (x.getFullYear() !== y || x.getMonth() !== mo || x.getDate() !== d) return null;
  return x;
}

/** Build a `placedAt` filter for Prisma from optional `from` / `to` date strings. */
export function placedAtRangeFilter(from: string | null | undefined, to: string | null | undefined): Prisma.DateTimeFilter | null {
  const filter: Prisma.DateTimeFilter = {};
  const f = from?.trim();
  const t = to?.trim();
  if (f) {
    const d = parseYmdLocal(f);
    if (d) filter.gte = d;
  }
  if (t) {
    const d = parseYmdLocal(t);
    if (d) {
      d.setHours(23, 59, 59, 999);
      filter.lte = d;
    }
  }
  if (Object.keys(filter).length === 0) return null;
  return filter;
}
