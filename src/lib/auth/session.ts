import "server-only";

import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/server";

export async function requireSession() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  return session;
}

export async function getOptionalSession() {
  return auth();
}
