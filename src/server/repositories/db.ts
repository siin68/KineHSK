import { PrismaClient, Prisma } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const globalDb = globalThis as typeof globalThis & {
  kineDb?: PrismaClient;
  kineModels?: string;
};
// Khi thêm model, hot reload có thể giữ client cũ trên globalThis.
if (process.env.NODE_ENV === "development") {
  const models = Object.keys(Prisma.ModelName).join(",");
  if (globalDb.kineModels !== models) {
    const old = globalDb.kineDb;
    globalDb.kineDb = undefined;
    globalDb.kineModels = models;
    if (old) void old.$disconnect();
  }
}
export const db = (globalDb.kineDb ??= new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    connectionTimeoutMillis: 6000,
  }),
}));
export type Tx = Prisma.TransactionClient;
export const json = (input: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(input));
export async function lock(tx: Tx, scope: string) {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended(${scope}, 0))`;
}
