import { z } from "zod";

const envString = z.preprocess((value) => {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}, z.string().optional());

const serverEnvSchema = z.object({
  DATABASE_URL: envString,
  AUTH_SECRET: envString,
  OPENAI_API_KEY: envString,
  ANTHROPIC_API_KEY: envString,
  BLOB_READ_WRITE_TOKEN: envString,
  NEXT_PUBLIC_APP_URL: envString.default("http://localhost:3000"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  AI_PROVIDER: z.enum(["openai", "anthropic"]).default("openai"),
  AI_PLANNER_MODEL: envString.default("openai/gpt-5.4"),
  AI_WRITER_MODEL: envString.default("openai/gpt-5.4"),
  AI_STRUCTURED_MODEL: envString.default("openai/gpt-5.4"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | undefined;

export function getServerEnv() {
  if (!cachedEnv) {
    cachedEnv = serverEnvSchema.parse(process.env);
  }

  return cachedEnv;
}

export function requireDatabaseUrl() {
  const env = getServerEnv();

  if (!env.DATABASE_URL) {
    throw new Error("Missing DATABASE_URL. Add it to your local env or Vercel project.");
  }

  return env.DATABASE_URL;
}

export function hasAnyAiCredential() {
  const env = getServerEnv();
  return Boolean(env.OPENAI_API_KEY || env.ANTHROPIC_API_KEY);
}
