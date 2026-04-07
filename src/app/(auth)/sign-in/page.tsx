import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/auth-form";
import { BrandMark } from "@/components/layout/brand-mark";
import { getOptionalSession } from "@/lib/auth/session";

export default async function SignInPage() {
  const session = await getOptionalSession();

  if (session?.user?.id) {
    redirect("/projects");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-8 lg:px-10">
      <BrandMark className="mb-12" />
      <div className="grid flex-1 gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="space-y-6">
          <p className="text-xs tracking-[0.24em] text-muted-foreground uppercase">
            Return to your manuscript
          </p>
          <h1 className="font-heading text-6xl leading-none text-foreground">
            Continue with continuity already in place.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-muted-foreground">
            Sign in to revisit project plans, chapter drafts, warning queues, and the state that
            keeps your story coherent from chapter to chapter.
          </p>
          <p className="text-sm text-muted-foreground">
            Need an account?{" "}
            <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/sign-up">
              Create one here
            </Link>
            .
          </p>
        </div>
        <AuthForm mode="sign-in" />
      </div>
    </main>
  );
}
