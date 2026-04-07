import { auth } from "@/lib/auth/server";

export async function requireApiUser() {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  return session.user;
}
