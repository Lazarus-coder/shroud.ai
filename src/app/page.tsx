import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpenText, Layers3, Sparkles } from "lucide-react";

import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getOptionalSession } from "@/lib/auth/session";

const featureCards = [
  {
    icon: Layers3,
    title: "Layered canon memory",
    description:
      "World rules, character state, plot threads, and chapter-local context stay separate so generation does not depend on one giant conversation.",
  },
  {
    icon: Sparkles,
    title: "Inspectable pipeline",
    description:
      "Every chapter follows the same path: plan, assemble context, write, extract state, validate continuity, then persist the new canon.",
  },
  {
    icon: BookOpenText,
    title: "Novel-first workspace",
    description:
      "Track chapters, warnings, story bible changes, and manuscript exports in one Vercel-ready studio.",
  },
];

export default async function HomePage() {
  const session = await getOptionalSession();

  if (session?.user?.id) {
    redirect("/projects");
  }

  return (
    <main className="relative isolate overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(circle_at_top,rgba(206,182,128,0.35),transparent_50%),linear-gradient(180deg,rgba(16,28,24,0.08),transparent)]" />
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <BrandMark />
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/sign-up">Create account</Link>
            </Button>
          </div>
        </header>

        <div className="grid flex-1 items-center gap-16 py-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-8">
            <div className="inline-flex items-center rounded-full border border-border/70 bg-background/80 px-4 py-2 text-xs tracking-[0.24em] text-muted-foreground uppercase shadow-sm backdrop-blur">
              Continuity-first longform fiction studio
            </div>
            <div className="space-y-6">
              <h1 className="max-w-4xl font-heading text-6xl leading-[0.92] text-foreground md:text-7xl">
                Build novels chapter by chapter without losing the canon.
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
                Shroud keeps stable world rules, dynamic story state, plot pressure, and validation
                warnings in a single inspectable workflow built for Vercel deployment.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Button asChild size="lg" className="min-w-44">
                <Link href="/sign-up">
                  Start a project
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-w-44 border-border/70 bg-background/70">
                <Link href="/sign-in">Open the workspace</Link>
              </Button>
            </div>
          </div>

          <Card className="border-border/70 bg-card/85 shadow-2xl backdrop-blur">
            <CardHeader className="space-y-5">
              <CardDescription className="tracking-[0.24em] uppercase">Vertical slice</CardDescription>
              <CardTitle className="font-heading text-4xl">
                Plan, generate chapter one, validate, and export.
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {featureCards.map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex gap-4 rounded-2xl border border-border/60 bg-background/70 p-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border/60 bg-card/80">
                    <Icon className="size-5 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-medium text-foreground">{title}</h2>
                    <p className="text-sm leading-6 text-muted-foreground">{description}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
