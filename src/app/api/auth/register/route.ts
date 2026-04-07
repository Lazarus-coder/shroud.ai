import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { users } from "@/drizzle/schema";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/utils/api";
import { createId } from "@/lib/utils/id";

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(80),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError("Invalid registration payload.", 400, parsed.error.flatten());
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();

  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser) {
    return jsonError("An account with that email already exists.", 409);
  }

  const passwordHash = await hash(parsed.data.password, 12);

  await db.insert(users).values({
    id: createId("usr"),
    email,
    name: parsed.data.name.trim(),
    passwordHash,
  });

  return jsonOk({ ok: true });
}
