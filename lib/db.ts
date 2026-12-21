import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

const globalForDb = globalThis as unknown as {
  sql?: ReturnType<typeof postgres>;
};

export function getDb() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL ist nicht konfiguriert.");
  }

  if (!globalForDb.sql) {
    globalForDb.sql = postgres(connectionString, { max: 1 });
  }

  return drizzle(globalForDb.sql, { schema });
}
