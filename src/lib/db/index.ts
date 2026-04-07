import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { requireDatabaseUrl } from "@/lib/env";
import { schema } from "@/drizzle/schema";

let dbInstance: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function getDb() {
  if (!dbInstance) {
    const sql = neon(requireDatabaseUrl());
    dbInstance = drizzle(sql, { schema });
  }

  return dbInstance;
}
