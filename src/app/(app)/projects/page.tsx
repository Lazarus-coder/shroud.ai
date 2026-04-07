import Link from "next/link";
import { ArrowRight, BookOpenText, Sparkles } from "lucide-react";

import { CreateProjectDialog } from "@/components/project/create-project-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSession } from "@/lib/auth/session";
import { listProjectsForUser } from "@/lib/projects/repository";

export default async function ProjectsPage() {
  const session = await requireSession();
  const projects = await listProjectsForUser(session.user.id);

  return (
    <main className="space-y-8">
      <section className="grid gap-6 rounded-[2rem] border border-border/70 bg-card/80 p-6 shadow-xl backdrop-blur lg:grid-cols-[1.15fr_0.85fr] lg:p-8">
        <div className="space-y-4">
          <Badge variant="outline" className="border-border/60 bg-background/70 px-3 py-1 text-[0.7rem] tracking-[0.22em] uppercase">
            Continuity-first workspace
          </Badge>
          <h1 className="font-heading text-5xl leading-none text-foreground md:text-6xl">
            Shape the novel before the prose starts running.
          </h1>
          <p className="max-w-3xl text-base leading-8 text-muted-foreground md:text-lg">
            Start from premise, world rules, and style guidance. The planning pipeline will seed the
            story bible, chapter structure, and continuity-aware writing context for the rest of the book.
          </p>
          <CreateProjectDialog />
        </div>
        <Card className="border-border/60 bg-background/70">
          <CardHeader>
            <CardTitle className="font-heading text-3xl">First deliverable</CardTitle>
            <CardDescription>
              Sign in, create a project, generate the plan, draft chapter one, inspect warnings, and export a manuscript.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-7 text-muted-foreground">
            <div className="flex items-start gap-3">
              <BookOpenText className="mt-1 size-4 text-primary" />
              <p>Project inputs become durable canon instead of disappearing into a single chat thread.</p>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="mt-1 size-4 text-primary" />
              <p>Every generation step leaves behind inspectable state the next chapter can retrieve selectively.</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {projects.length === 0 ? (
          <Card className="md:col-span-2 xl:col-span-3 border-dashed border-border/70 bg-card/70">
            <CardHeader>
              <CardTitle className="font-heading text-3xl">No projects yet</CardTitle>
              <CardDescription>
                Create your first continuity-first fiction workspace to begin planning.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : null}

        {projects.map((project) => (
          <Card key={project.id} className="border-border/60 bg-card/80 shadow-sm">
            <CardHeader className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Badge variant="secondary">{project.status.replace("_", " ")}</Badge>
                <span className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
                  {project.targetChapterCount} chapters
                </span>
              </div>
              <div className="space-y-2">
                <CardTitle className="font-heading text-3xl">{project.title}</CardTitle>
                <CardDescription className="line-clamp-3 text-sm leading-7">
                  {project.premise}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-2 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Style:</span> {project.styleGuide}
                </p>
                <p>
                  <span className="font-medium text-foreground">Target length:</span>{" "}
                  {project.targetChapterLength} words / chapter
                </p>
              </div>
              <Button asChild className="w-full">
                <Link href={`/projects/${project.id}`}>
                  Open workspace
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>
    </main>
  );
}
