import Link from "next/link";
import { AlertTriangle, ArrowRight, BookCopy, Compass, ScrollText, ShieldAlert } from "lucide-react";

import { ApiActionButton } from "@/components/workspace/api-action-button";
import { ExportButtons } from "@/components/workspace/export-buttons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { getProjectWorkspaceSnapshot, listProjectsForUser } from "@/lib/projects/repository";

type WorkspaceSnapshot = NonNullable<
  Awaited<ReturnType<typeof getProjectWorkspaceSnapshot>>
>;

type ProjectList = Awaited<ReturnType<typeof listProjectsForUser>>;

export function ProjectWorkspace({
  snapshot,
  projectList,
  selectedChapterId,
}: {
  snapshot: WorkspaceSnapshot;
  projectList: ProjectList;
  selectedChapterId?: string;
}) {
  const activeChapter =
    snapshot.chapters.find((chapter) => chapter.id === selectedChapterId) ??
    snapshot.chapters[0] ??
    null;

  const activeWarnings = activeChapter
    ? snapshot.continuityWarnings.filter((warning) => warning.chapterId === activeChapter.id)
    : snapshot.continuityWarnings;

  const activeStates = activeChapter
    ? snapshot.characterStates.filter((state) => state.chapterId === activeChapter.id)
    : [];

  const entityById = new Map(snapshot.entities.map((entity) => [entity.id, entity]));
  const chapterDefaultTab = activeChapter?.latestDraft ? "draft" : snapshot.plan ? "plan" : "plan";
  const hasGeneratedDrafts = snapshot.chapters.some((chapter) => chapter.latestDraft);

  return (
    <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)_320px]">
      <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <Card className="border-border/70 bg-card/80 shadow-sm">
          <CardHeader className="space-y-2">
            <CardDescription className="tracking-[0.22em] uppercase">Project switcher</CardDescription>
            <CardTitle className="font-heading text-3xl">{snapshot.project.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {projectList.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className={`flex items-center justify-between rounded-2xl border px-3 py-3 text-sm transition-colors ${
                  project.id === snapshot.project.id
                    ? "border-primary/40 bg-primary/10 text-foreground"
                    : "border-border/50 bg-background/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="line-clamp-1">{project.title}</span>
                <ArrowRight className="size-4 shrink-0" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Tabs defaultValue="chapters" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-background/70">
            <TabsTrigger value="chapters">Chapters</TabsTrigger>
            <TabsTrigger value="entities">Entities</TabsTrigger>
            <TabsTrigger value="threads">Threads</TabsTrigger>
          </TabsList>
          <TabsContent value="chapters" className="mt-4">
            <Card className="border-border/70 bg-card/80">
              <CardHeader>
                <CardTitle className="font-heading text-2xl">Chapter tree</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[24rem] pr-4">
                  <div className="space-y-3">
                    {snapshot.chapters.map((chapter) => {
                      const isActive = activeChapter?.id === chapter.id;
                      return (
                        <Link
                          key={chapter.id}
                          href={`/projects/${snapshot.project.id}?chapter=${chapter.id}`}
                          className={`block rounded-2xl border px-4 py-3 transition-colors ${
                            isActive
                              ? "border-primary/40 bg-primary/10"
                              : "border-border/50 bg-background/60 hover:border-border/80"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
                                Chapter {chapter.chapterNumber}
                              </p>
                              <p className="font-medium text-foreground">{chapter.title}</p>
                            </div>
                            <Badge variant={chapter.latestDraft ? "default" : "secondary"}>
                              {chapter.status}
                            </Badge>
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                            {chapter.outlineBeat}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="entities" className="mt-4">
            <Card className="border-border/70 bg-card/80">
              <CardHeader>
                <CardTitle className="font-heading text-2xl">Story bible</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[24rem] pr-4">
                  <div className="space-y-3">
                    {snapshot.entities.map((entity) => (
                      <div key={entity.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-foreground">{entity.name}</p>
                          <Badge variant="outline">{entity.entityType}</Badge>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {entity.canonicalDescription}
                        </p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="threads" className="mt-4">
            <Card className="border-border/70 bg-card/80">
              <CardHeader>
                <CardTitle className="font-heading text-2xl">Plot threads</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[24rem] pr-4">
                  <div className="space-y-3">
                    {snapshot.plotThreads.map((thread) => (
                      <div key={thread.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-foreground">{thread.title}</p>
                          <Badge variant="outline">{thread.status}</Badge>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {thread.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </aside>

      <section className="space-y-6">
        <Card className="border-border/70 bg-card/85 shadow-xl">
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2">
                <CardDescription className="tracking-[0.22em] uppercase">Project overview</CardDescription>
                <CardTitle className="font-heading text-5xl">{snapshot.project.title}</CardTitle>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="border-border/60 bg-background/70">
                  {snapshot.project.status}
                </Badge>
                <Badge variant="outline" className="border-border/60 bg-background/70">
                  {snapshot.project.targetChapterCount} chapters
                </Badge>
                <Badge variant="outline" className="border-border/60 bg-background/70">
                  {snapshot.project.targetChapterLength} words
                </Badge>
              </div>
            </div>
            <p className="max-w-4xl text-base leading-8 text-muted-foreground">
              {snapshot.project.premise}
            </p>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {!snapshot.plan ? (
              <ApiActionButton
                endpoint={`/api/projects/${snapshot.project.id}/plan/generate`}
                label="Generate story plan"
                pendingLabel="Planning..."
                successMessage="Story plan generated."
              />
            ) : null}
            {snapshot.plan && snapshot.chapters.every((chapter) => !chapter.latestDraft) ? (
              <ApiActionButton
                endpoint={`/api/projects/${snapshot.project.id}/plan/regenerate`}
                label="Regenerate plan"
                pendingLabel="Replanning..."
                successMessage="Story plan regenerated."
                variant="outline"
              />
            ) : null}
            {snapshot.plan && activeChapter ? (
              <ApiActionButton
                endpoint={`/api/chapters/${activeChapter.id}/${activeChapter.latestDraft ? "regenerate" : "generate"}`}
                label={activeChapter.latestDraft ? "Regenerate chapter" : "Generate chapter"}
                pendingLabel={activeChapter.latestDraft ? "Regenerating..." : "Generating..."}
                successMessage={
                  activeChapter.latestDraft
                    ? `Chapter ${activeChapter.chapterNumber} regenerated.`
                    : `Chapter ${activeChapter.chapterNumber} generated.`
                }
              />
            ) : null}
            {activeChapter?.latestDraft ? (
              <ApiActionButton
                endpoint={`/api/chapters/${activeChapter.id}/validate`}
                label="Recheck continuity"
                pendingLabel="Checking..."
                successMessage="Continuity report refreshed."
                variant="outline"
              />
            ) : null}
            {hasGeneratedDrafts ? <ExportButtons projectId={snapshot.project.id} /> : null}
          </CardContent>
        </Card>

        <Tabs defaultValue={chapterDefaultTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-background/70">
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="bible">Story Bible</TabsTrigger>
            <TabsTrigger value="draft">Draft</TabsTrigger>
            <TabsTrigger value="warnings">Warnings</TabsTrigger>
          </TabsList>

          <TabsContent value="plan" className="mt-4 space-y-4">
            {snapshot.plan ? (
              <>
                <Card className="border-border/70 bg-card/80">
                  <CardHeader>
                    <CardTitle className="font-heading text-3xl">Story brief</CardTitle>
                    <CardDescription>{snapshot.plan.synopsis}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {snapshot.plan.actStructure.map((act) => (
                      <div key={`${act.actNumber}-${act.title}`} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-heading text-2xl">
                            Act {act.actNumber}: {act.title}
                          </h3>
                          <Badge variant="outline">
                            Chapters {act.startChapter}-{act.endChapter}
                          </Badge>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">{act.purpose}</p>
                        <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                          {act.turningPoints.map((point) => (
                            <li key={point}>• {point}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-border/70 bg-card/80">
                  <CardHeader>
                    <CardTitle className="font-heading text-3xl">Chapter outline</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-4 lg:grid-cols-2">
                    {snapshot.chapters.map((chapter) => (
                      <div key={chapter.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-foreground">
                            Chapter {chapter.chapterNumber}: {chapter.title}
                          </p>
                          <Badge variant="secondary">Act {chapter.planData?.actNumber ?? "?"}</Badge>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {chapter.outlineBeat}
                        </p>
                        {chapter.planData ? (
                          <div className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                            <p>
                              <span className="font-medium text-foreground">Objective:</span>{" "}
                              {chapter.planData.objective}
                            </p>
                            <p>
                              <span className="font-medium text-foreground">Conflict:</span>{" "}
                              {chapter.planData.conflict}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="border-dashed border-border/70 bg-card/70">
                <CardHeader>
                  <CardTitle className="font-heading text-3xl">No plan yet</CardTitle>
                  <CardDescription>
                    Generate the novel plan first so chapter context can retrieve from stable canon.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="bible" className="mt-4">
            <Card className="border-border/70 bg-card/80">
              <CardHeader>
                <CardTitle className="font-heading text-3xl">Canon records</CardTitle>
                <CardDescription>
                  Stable entities, world rules, and plot threads available for retrieval during generation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 xl:grid-cols-2">
                  {snapshot.entities.map((entity) => (
                    <div key={entity.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-medium text-foreground">{entity.name}</h3>
                        <Badge variant="outline">{entity.entityType}</Badge>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {entity.canonicalDescription}
                      </p>
                    </div>
                  ))}
                </div>
                <Separator />
                <div className="space-y-4">
                  <h3 className="font-heading text-3xl">Plot pressure</h3>
                  <div className="grid gap-4 xl:grid-cols-2">
                    {snapshot.plotThreads.map((thread) => (
                      <div key={thread.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <h4 className="font-medium text-foreground">{thread.title}</h4>
                          <Badge variant="outline">{thread.status}</Badge>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {thread.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="draft" className="mt-4">
            {activeChapter?.latestDraft ? (
              <Card className="border-border/70 bg-card/80">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <CardTitle className="font-heading text-4xl">
                        Chapter {activeChapter.chapterNumber}
                      </CardTitle>
                      <CardDescription>{activeChapter.title}</CardDescription>
                    </div>
                    <Badge variant="outline">
                      Draft v{activeChapter.latestDraft.draftVersion}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <article className="rounded-[1.75rem] border border-border/60 bg-background/70 p-6 text-base leading-8 whitespace-pre-wrap text-foreground">
                    {activeChapter.latestDraft.contentMarkdown}
                  </article>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed border-border/70 bg-card/70">
                <CardHeader>
                  <CardTitle className="font-heading text-3xl">No chapter draft yet</CardTitle>
                  <CardDescription>
                    Select a chapter and run generation to create a prose draft plus structured continuity state.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="warnings" className="mt-4">
            <Card className="border-border/70 bg-card/80">
              <CardHeader>
                <CardTitle className="font-heading text-3xl">Continuity warnings</CardTitle>
                <CardDescription>
                  Review contradictions, risks, and softer notes before continuing to the next chapter.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeWarnings.length === 0 ? (
                  <Alert className="border-border/60 bg-background/70">
                    <ShieldAlert className="size-4" />
                    <AlertTitle>No open warnings</AlertTitle>
                    <AlertDescription>
                      The latest validation pass did not leave any persisted warnings for this chapter.
                    </AlertDescription>
                  </Alert>
                ) : (
                  activeWarnings.map((warning) => (
                    <Alert key={warning.id} className="border-border/60 bg-background/70">
                      <AlertTriangle className="size-4" />
                      <AlertTitle className="flex items-center gap-2">
                        <span>{warning.warningType}</span>
                        <Badge variant="outline">{warning.severity}</Badge>
                      </AlertTitle>
                      <AlertDescription className="mt-2 text-sm leading-6">
                        {warning.message}
                      </AlertDescription>
                    </Alert>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </section>

      <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <Card className="border-border/70 bg-card/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-3xl">
              <ShieldAlert className="size-5" />
              Continuity
            </CardTitle>
            <CardDescription>
              {activeChapter?.continuityReport?.summary ??
                "Run a chapter generation or validation pass to populate the warning panel."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeWarnings.slice(0, 4).map((warning) => (
              <div key={warning.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-foreground">{warning.warningType}</p>
                  <Badge variant="outline">{warning.severity}</Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{warning.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-3xl">
              <Compass className="size-5" />
              Chapter context
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeChapter?.contextPackage ? (
              <>
                <div className="rounded-2xl border border-border/50 bg-background/60 p-4">
                  <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">Objective</p>
                  <p className="mt-2 text-sm leading-6 text-foreground">
                    {activeChapter.contextPackage.chapterObjective}
                  </p>
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/60 p-4">
                  <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">Conflict</p>
                  <p className="mt-2 text-sm leading-6 text-foreground">
                    {activeChapter.contextPackage.chapterConflict}
                  </p>
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/60 p-4">
                  <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">Continuity focus</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {activeChapter.contextPackage.continuityFocus.map((item) => (
                      <Badge key={item} variant="secondary">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                Generate the selected chapter to save the assembled context package here.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-3xl">
              <ScrollText className="size-5" />
              State changes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeStates.length === 0 ? (
              <p className="text-sm leading-6 text-muted-foreground">
                Character state records will appear here after extraction and state rebuild.
              </p>
            ) : (
              activeStates.map((state) => (
                <div key={state.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                  <p className="font-medium text-foreground">
                    {entityById.get(state.characterEntityId)?.name ?? "Character"}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {state.stateSummary}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-3xl">
              <BookCopy className="size-5" />
              Open threads
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {snapshot.plotThreads
              .filter((thread) => thread.status !== "resolved" && thread.status !== "abandoned")
              .slice(0, 5)
              .map((thread) => (
                <div key={thread.id} className="rounded-2xl border border-border/50 bg-background/60 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-foreground">{thread.title}</p>
                    <Badge variant="outline">{thread.status}</Badge>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{thread.description}</p>
                </div>
              ))}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
