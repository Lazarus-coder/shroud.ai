import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import {
  chapters,
  chapterDrafts,
  characterStates,
  continuityWarnings,
  plotThreads,
  projectPlans,
  projects,
  storyEntities,
} from "@/drizzle/schema";
import { getDb } from "@/lib/db";
import {
  actSchema,
  chapterPlanSchema,
  contextPackageSchema,
  continuityReportSchema,
  extractedStateSchema,
} from "@/lib/orchestration/schemas";
import { createId } from "@/lib/utils/id";

export const projectInputSchema = z.object({
  title: z.string().min(2).max(120),
  premise: z.string().min(20).max(5000),
  worldSetting: z.string().min(20).max(5000),
  background: z.string().min(20).max(5000),
  styleGuide: z.string().min(10).max(4000),
  targetChapterCount: z.coerce.number().int().min(1).max(40),
  targetChapterLength: z.coerce.number().int().min(500).max(6000),
});

export const projectUpdateSchema = projectInputSchema.partial();

export type ProjectInput = z.infer<typeof projectInputSchema>;
export type ProjectRecord = typeof projects.$inferSelect;
export type ChapterRecord = typeof chapters.$inferSelect;
export type ChapterDraftRecord = typeof chapterDrafts.$inferSelect;
export type EntityRecord = typeof storyEntities.$inferSelect;
export type PlotThreadRecord = typeof plotThreads.$inferSelect;
export type CharacterStateRecord = typeof characterStates.$inferSelect;
export type ContinuityWarningRecord = typeof continuityWarnings.$inferSelect;
export type ProjectPlanRecord = typeof projectPlans.$inferSelect;

function parseJson<T>(schema: z.ZodType<T>, value: unknown): T | null {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function listProjectsForUser(userId: string) {
  const db = getDb();

  return db
    .select()
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.updatedAt));
}

export async function createProjectForUser(userId: string, input: ProjectInput) {
  const db = getDb();
  const [project] = await db
    .insert(projects)
    .values({
      id: createId("prj"),
      userId,
      ...input,
      title: input.title.trim(),
      premise: input.premise.trim(),
      worldSetting: input.worldSetting.trim(),
      background: input.background.trim(),
      styleGuide: input.styleGuide.trim(),
    })
    .returning();

  return project;
}

export async function getProjectForUser(projectId: string, userId: string) {
  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);

  return project ?? null;
}

export async function updateProjectForUser(
  projectId: string,
  userId: string,
  updates: Partial<ProjectInput>,
) {
  const db = getDb();
  const [project] = await db
    .update(projects)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning();

  return project ?? null;
}

export async function deleteProjectForUser(projectId: string, userId: string) {
  const db = getDb();
  const [project] = await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning({ id: projects.id });

  return Boolean(project);
}

export async function getLatestPlanForProject(projectId: string) {
  const db = getDb();
  const [plan] = await db
    .select()
    .from(projectPlans)
    .where(eq(projectPlans.projectId, projectId))
    .orderBy(desc(projectPlans.version), desc(projectPlans.createdAt))
    .limit(1);

  if (!plan) {
    return null;
  }

  return {
    ...plan,
    actStructure: parseJson(z.array(actSchema), plan.actStructureJson) ?? [],
  };
}

export async function getChaptersForProject(projectId: string) {
  const db = getDb();
  return db
    .select()
    .from(chapters)
    .where(eq(chapters.projectId, projectId))
    .orderBy(asc(chapters.chapterNumber));
}

export async function getChapterForUser(chapterId: string, userId: string) {
  const db = getDb();
  const rows = await db
    .select({
      chapter: chapters,
      project: projects,
    })
    .from(chapters)
    .innerJoin(projects, eq(chapters.projectId, projects.id))
    .where(and(eq(chapters.id, chapterId), eq(projects.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function getLatestDraftsByChapterIds(chapterIds: string[]) {
  const db = getDb();

  if (chapterIds.length === 0) {
    return new Map<string, ChapterDraftRecord>();
  }

  const drafts = await db
    .select()
    .from(chapterDrafts)
    .where(inArray(chapterDrafts.chapterId, chapterIds))
    .orderBy(desc(chapterDrafts.draftVersion), desc(chapterDrafts.createdAt));

  const draftMap = new Map<string, ChapterDraftRecord>();

  for (const draft of drafts) {
    if (!draftMap.has(draft.chapterId)) {
      draftMap.set(draft.chapterId, draft);
    }
  }

  return draftMap;
}

export async function getProjectWorkspaceSnapshot(projectId: string, userId: string) {
  const [project, plan, chapterRows, entities, threads, warnings, states] = await Promise.all([
    getProjectForUser(projectId, userId),
    getLatestPlanForProject(projectId),
    getChaptersForProject(projectId),
    getEntitiesForProject(projectId),
    getPlotThreadsForProject(projectId),
    getContinuityWarningsForProject(projectId),
    getCharacterStatesForProject(projectId),
  ]);

  if (!project) {
    return null;
  }

  const draftsByChapterId = await getLatestDraftsByChapterIds(chapterRows.map((chapter) => chapter.id));

  const chapterData = chapterRows.map((chapter) => ({
    ...chapter,
    planData: parseJson(chapterPlanSchema, chapter.planDataJson),
    contextPackage: parseJson(contextPackageSchema, chapter.contextPackageJson),
    extractedState: parseJson(extractedStateSchema, chapter.extractedStateJson),
    continuityReport: parseJson(continuityReportSchema, chapter.continuityReportJson),
    latestDraft: draftsByChapterId.get(chapter.id) ?? null,
  }));

  return {
    project,
    plan,
    chapters: chapterData,
    entities,
    plotThreads: threads,
    continuityWarnings: warnings,
    characterStates: states,
  };
}

export async function getEntitiesForProject(projectId: string) {
  const db = getDb();
  return db
    .select()
    .from(storyEntities)
    .where(eq(storyEntities.projectId, projectId))
    .orderBy(asc(storyEntities.entityType), asc(storyEntities.name));
}

export async function getPlotThreadsForProject(projectId: string) {
  const db = getDb();
  return db
    .select()
    .from(plotThreads)
    .where(eq(plotThreads.projectId, projectId))
    .orderBy(desc(plotThreads.priority), asc(plotThreads.title));
}

export async function getContinuityWarningsForProject(projectId: string) {
  const db = getDb();
  return db
    .select()
    .from(continuityWarnings)
    .where(eq(continuityWarnings.projectId, projectId))
    .orderBy(desc(continuityWarnings.createdAt));
}

export async function getCharacterStatesForProject(projectId: string) {
  const db = getDb();
  return db
    .select()
    .from(characterStates)
    .where(eq(characterStates.projectId, projectId))
    .orderBy(desc(characterStates.createdAt));
}
