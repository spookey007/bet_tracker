import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

/** Handles copy-paste mistakes where the key is included in the value. */
function normalizeDatabaseUrlFromEnv(raw: string): string {
  let t = raw.trim();
  const lower = t.toLowerCase();
  if (lower.startsWith("database_url=")) {
    t = t.slice("DATABASE_URL=".length).trim();
  }
  return t;
}

function createPrismaClient() {
  const connectionString = normalizeDatabaseUrlFromEnv(process.env.DATABASE_URL ?? "");
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set.");
  }
  const lower = connectionString.toLowerCase();
  if (!lower.startsWith("postgres://") && !lower.startsWith("postgresql://")) {
    throw new Error(
      "DATABASE_URL must be a PostgreSQL connection string (e.g. postgresql://... from Neon). " +
        "For local SQLite, switch prisma/schema.prisma back to provider = \"sqlite\" and use the better-sqlite3 adapter.",
    );
  }

  const pool =
    globalForPrisma.pgPool ??
    new Pool({
      connectionString,
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    });
  globalForPrisma.pgPool = pool;

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
