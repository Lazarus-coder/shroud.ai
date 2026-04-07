import "server-only";

import { Output, generateText } from "ai";
import { asc, desc, eq, inArray } from "drizzle-orm";

import {
  chapterEvents,
  chapterDrafts,
  chapters,
  characterStates,
  continuityWarnings,
  generationRuns,
  plotThreads,
  projectPlans,
  projects,
  storyEntities,
} from "@/drizzle/schema";
import { resolveLanguageModel } from "@/lib/ai/models";
import { getDb } from "@/lib/db";
import {
  buildExtractorPrompt,
  buildPlannerPrompt,
  buildValidatorPrompt,
  buildWriterPrompt,
  buildWriterSystemPrompt,
} from "@/lib/orchestration/prompts";
import {
  type ChapterPlan,
  type ContextPackage,
  chapterPlanSchema,
  contextPackageSchema,
  continuityReportSchema,
  extractedStateSchema,
  planOutputSchema,
} from "@/lib/orchestration/schemas";
import {
  getChapterForUser,
  getChaptersForProject,
  getEntitiesForProject,
  getLatestPlanForProject,
  getPlotThreadsForProject,
  getProjectForUser,
} from "@/lib/projects/repository";
import { collectHeuristicWarnings, mergeContinuityReports } from "@/lib/validation/heuristics";
import { createId } from "@/lib/utils/id";

type RunUsage = {
  inputTokens?: number;
  outputTokens?: number;
};

function serializeCostEstimate() {
  return null;
}

async function insertGenerationRun({
  projectId,
  chapterId,
  runType,
  modelName,
  promptVersion,
  inputJson,
  outputJson,
  status,
  latencyMs,
  usage,
}: {
  projectId: string;
  chapterId?: string | null;
  runType: string;
  modelName: string;
  promptVersion: string;
  inputJson: unknown;
  outputJson: unknown;
  status: "completed" | "failed";
  latencyMs: number;
  usage?: RunUsage;
}) {
  const db = getDb();
  await db.insert(generationRuns).values({
    id: createId("run"),
    projectId,
    chapterId: chapterId ?? null,
    runType,
    modelName,
    promptVersion,
    inputJson,
    outputJson,
    status,
    latencyMs,
    tokenUsageInput: usage?.inputTokens ?? null,
    tokenUsageOutput: usage?.outputTokens ?? null,
    costEstimate: serializeCostEstimate(),
  });
}

function normalizePlanChapters(chaptersToNormalize: ChapterPlan[], targetChapterCount: number) {
  const sorted = [...chaptersToNormalize].sort((a, b) => a.chapterNumber - b.chapterNumber);
  const trimmed = sorted.slice(0, targetChapterCount).map((chapter, index) => ({
    ...chapter,
    chapterNumber: index + 1,
  }));

  while (trimmed.length < targetChapterCount) {
    const chapterNumber = trimmed.length + 1;
    const previous = trimmed[trimmed.length - 1];
    trimmed.push({
      chapterNumber,
      actNumber: previous?.actNumber ?? 1,
      title: `Chapter ${chapterNumber}`,
      outlineBeat: "Bridge the previous conflict into the next turning point.",
      objective: "Escalate the central conflict while preserving continuity.",
      conflict: "The protagonist is forced to react before they have enough certainty.",
      keyCharacters: previous?.keyCharacters ?? [],
      expectedStateChanges: [],
    });
  }

  return trimmed;
}

function getKnownEntityNames(entityRows: Awaited<ReturnType<typeof getEntitiesForProject>>) {
  return entityRows.map((entity) => entity.name);
}

async function assembleContextPackage({
  projectId,
  chapterId,
}: {
  projectId: string;
  chapterId: string;
}): Promise<ContextPackage> {
  const db = getDb();
  const [plan, chapterRows, entityRows, threadRows, stateRows, project] = await Promise.all([
    getLatestPlanForProject(projectId),
    getChaptersForProject(projectId),
    getEntitiesForProject(projectId),
    getPlotThreadsForProject(projectId),
    db
      .select()
      .from(characterStates)
      .where(eq(characterStates.projectId, projectId))
      .orderBy(desc(characterStates.createdAt)),
    db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1)
      .then((rows) => rows[0] ?? null),
  ]);

  if (!project) {
    throw new Error("Project not found while assembling chapter context.");
  }

  const chapter = chapterRows.find((row) => row.id === chapterId);

  if (!chapter) {
    throw new Error("Chapter not found while assembling context.");
  }

  const parsedPlanData = chapterPlanSchema.safeParse(chapter.planDataJson);
  const planData = parsedPlanData.success
    ? parsedPlanData.data
    : {
        chapterNumber: chapter.chapterNumber,
        actNumber: 1,
        title: chapter.title,
        outlineBeat: chapter.outlineBeat,
        objective: chapter.outlineBeat,
        conflict: "Escalate the existing tension.",
        keyCharacters: [],
        expectedStateChanges: [],
      };

  const actContext =
    plan?.actStructure.find(
      (act) =>
        chapter.chapterNumber >= act.startChapter && chapter.chapterNumber <= act.endChapter,
    ) ?? null;

  const recentChapterRecaps = chapterRows
    .filter((row) => row.chapterNumber < chapter.chapterNumber && row.summary)
    .slice(-2)
    .map((row) => ({
      chapterNumber: row.chapterNumber,
      title: row.title,
      summary: row.summary ?? "",
    }));

  const latestStateByCharacter = new Map<string, (typeof stateRows)[number]>();
  for (const state of stateRows) {
    if (!latestStateByCharacter.has(state.characterEntityId)) {
      latestStateByCharacter.set(state.characterEntityId, state);
    }
  }

  const relevantCharacters = entityRows
    .filter((entity) => entity.entityType === "character")
    .filter((entity) => {
      if (planData.keyCharacters.length === 0) {
        return true;
      }

      return planData.keyCharacters.some(
        (name: string) => name.toLowerCase() === entity.name.toLowerCase(),
      );
    })
    .slice(0, 8)
    .map((entity) => {
      const latestState = latestStateByCharacter.get(entity.id);
      const metadata =
        entity.metadataJson && typeof entity.metadataJson === "object"
          ? (entity.metadataJson as Record<string, unknown>)
          : {};

      return {
        name: entity.name,
        role: typeof metadata.role === "string" ? metadata.role : undefined,
        canonicalDescription: entity.canonicalDescription,
        latestState: latestState
          ? {
              physicalState: latestState.physicalState,
              emotionalState: latestState.emotionalState,
              goals: latestState.goals,
              locationName: undefined,
              stateSummary: latestState.stateSummary,
            }
          : null,
      };
    });

  const relevantWorldRules = entityRows
    .filter((entity) => entity.entityType !== "character")
    .slice(0, 10)
    .map((entity) => ({
      name: entity.name,
      entityType: entity.entityType,
      canonicalDescription: entity.canonicalDescription,
    }));

  const openPlotThreads = threadRows
    .filter((thread) => thread.status !== "resolved" && thread.status !== "abandoned")
    .slice(0, 8)
    .map((thread) => ({
      title: thread.title,
      status: thread.status,
      description: thread.description,
      priority: thread.priority,
    }));

  return contextPackageSchema.parse({
    chapterId: chapter.id,
    chapterNumber: chapter.chapterNumber,
    chapterTitle: chapter.title,
    chapterObjective: planData.objective,
    chapterConflict: planData.conflict,
    outlineBeat: planData.outlineBeat,
    styleGuidance: project.styleGuide,
    storyBrief: plan?.synopsis ?? project.premise,
    actContext,
    recentChapterRecaps,
    relevantCharacters,
    relevantWorldRules,
    openPlotThreads,
    continuityFocus: [
      ...planData.expectedStateChanges,
      ...(actContext?.turningPoints ?? []),
    ].slice(0, 8),
  });
}

async function rebuildProjectDerivedState(projectId: string) {
  const db = getDb();
  const [entityRows, threadRows, chapterRows] = await Promise.all([
    getEntitiesForProject(projectId),
    getPlotThreadsForProject(projectId),
    db
      .select()
      .from(chapters)
      .where(eq(chapters.projectId, projectId))
      .orderBy(asc(chapters.chapterNumber)),
  ]);

  await db.transaction(async (tx) => {
    await tx.delete(characterStates).where(eq(characterStates.projectId, projectId));
    await tx.delete(chapterEvents).where(eq(chapterEvents.projectId, projectId));
    await tx.delete(continuityWarnings).where(eq(continuityWarnings.projectId, projectId));

    const seedEntities = entityRows.filter((entity) => {
      const metadata =
        entity.metadataJson && typeof entity.metadataJson === "object"
          ? (entity.metadataJson as Record<string, unknown>)
          : {};
      return metadata.source === "plan";
    });
    const nonSeedEntities = entityRows.filter((entity) => !seedEntities.includes(entity));

    if (nonSeedEntities.length > 0) {
      await tx
        .delete(storyEntities)
        .where(inArray(storyEntities.id, nonSeedEntities.map((entity) => entity.id)));
    }

    const seedThreads = threadRows.filter((thread) => {
      const metadata =
        thread.metadataJson && typeof thread.metadataJson === "object"
          ? (thread.metadataJson as Record<string, unknown>)
          : {};
      return metadata.source === "plan";
    });
    const nonSeedThreads = threadRows.filter((thread) => !seedThreads.includes(thread));

    if (nonSeedThreads.length > 0) {
      await tx
        .delete(plotThreads)
        .where(inArray(plotThreads.id, nonSeedThreads.map((thread) => thread.id)));
    }

    for (const thread of seedThreads) {
      const metadata =
        thread.metadataJson && typeof thread.metadataJson === "object"
          ? (thread.metadataJson as Record<string, unknown>)
          : {};
      await tx
        .update(plotThreads)
        .set({
          description:
            typeof metadata.seedDescription === "string"
              ? metadata.seedDescription
              : thread.description,
          status:
            typeof metadata.seedStatus === "string" ? metadata.seedStatus : "open",
          introducedInChapterId: null,
          resolvedInChapterId: null,
          priority:
            typeof metadata.seedPriority === "number" ? metadata.seedPriority : thread.priority,
          updatedAt: new Date(),
        })
        .where(eq(plotThreads.id, thread.id));
    }

    const entityState = new Map<string, Awaited<ReturnType<typeof getEntitiesForProject>>[number]>();
    for (const entity of seedEntities) {
      entityState.set(`${entity.entityType}:${entity.name.toLowerCase()}`, entity);
    }

    const threadState = new Map<string, Awaited<ReturnType<typeof getPlotThreadsForProject>>[number]>();
    for (const thread of seedThreads) {
      threadState.set(thread.title.toLowerCase(), thread);
    }

    for (const chapter of chapterRows) {
      const extraction = extractedStateSchema.safeParse(chapter.extractedStateJson);
      const report = continuityReportSchema.safeParse(chapter.continuityReportJson);

      if (!extraction.success) {
        continue;
      }

      const extractedState = extraction.data;

      for (const entity of extractedState.newEntities) {
        const key = `${entity.entityType}:${entity.name.toLowerCase()}`;
        if (!entityState.has(key)) {
          const [createdEntity] = await tx
            .insert(storyEntities)
            .values({
              id: createId("ent"),
              projectId,
              entityType: entity.entityType,
              name: entity.name,
              canonicalDescription: entity.canonicalDescription,
              metadataJson: {
                ...entity.metadata,
                source: "chapter",
                introducedInChapterId: chapter.id,
              },
            })
            .returning();

          entityState.set(key, createdEntity);
        }
      }

      for (const change of extractedState.characterStateChanges) {
        const characterKey = `character:${change.characterName.toLowerCase()}`;
        let characterEntity = entityState.get(characterKey);

        if (!characterEntity) {
          const [createdCharacter] = await tx
            .insert(storyEntities)
            .values({
              id: createId("ent"),
              projectId,
              entityType: "character",
              name: change.characterName,
              canonicalDescription: change.stateSummary,
              metadataJson: {
                source: "chapter",
                introducedInChapterId: chapter.id,
              },
            })
            .returning();

          characterEntity = createdCharacter;
          entityState.set(characterKey, createdCharacter);
        }

        let locationEntityId: string | null = null;
        if (change.locationName) {
          const locationKey = `location:${change.locationName.toLowerCase()}`;
          let locationEntity = entityState.get(locationKey);
          if (!locationEntity) {
            const [createdLocation] = await tx
              .insert(storyEntities)
              .values({
                id: createId("ent"),
                projectId,
                entityType: "location",
                name: change.locationName,
                canonicalDescription: `${change.locationName} is referenced as a current location in chapter ${chapter.chapterNumber}.`,
                metadataJson: {
                  source: "chapter",
                  introducedInChapterId: chapter.id,
                },
              })
              .returning();

            locationEntity = createdLocation;
            entityState.set(locationKey, createdLocation);
          }
          locationEntityId = locationEntity.id;
        }

        await tx.insert(characterStates).values({
          id: createId("cst"),
          projectId,
          characterEntityId: characterEntity.id,
          chapterId: chapter.id,
          physicalState: change.physicalState,
          emotionalState: change.emotionalState,
          goals: change.goals,
          relationshipsJson: change.relationships,
          secretsKnownJson: change.secretsKnown,
          locationEntityId,
          inventoryJson: change.inventory,
          stateSummary: change.stateSummary,
        });
      }

      for (const event of extractedState.events) {
        await tx.insert(chapterEvents).values({
          id: createId("evt"),
          projectId,
          chapterId: chapter.id,
          eventType: event.eventType,
          description: event.description,
          involvedEntitiesJson: event.involvedEntityNames,
          eventOrder: event.order,
          metadataJson: {
            importance: event.importance,
          },
        });
      }

      for (const threadChange of extractedState.plotThreadChanges) {
        const key = threadChange.title.toLowerCase();
        const existingThread = threadState.get(key);

        if (!existingThread) {
          const [createdThread] = await tx
            .insert(plotThreads)
            .values({
              id: createId("thr"),
              projectId,
              title: threadChange.title,
              description: threadChange.description,
              status: threadChange.status,
              introducedInChapterId: chapter.id,
              resolvedInChapterId:
                threadChange.status === "resolved" ? chapter.id : null,
              priority: threadChange.priority,
              metadataJson: {
                source: "chapter",
              },
            })
            .returning();

          threadState.set(key, createdThread);
          continue;
        }

        const [updatedThread] = await tx
          .update(plotThreads)
          .set({
            description: threadChange.description,
            status: threadChange.status,
            introducedInChapterId:
              existingThread.introducedInChapterId ??
              (threadChange.action === "open" ? chapter.id : existingThread.introducedInChapterId),
            resolvedInChapterId:
              threadChange.status === "resolved" ? chapter.id : null,
            priority: threadChange.priority,
            updatedAt: new Date(),
          })
          .where(eq(plotThreads.id, existingThread.id))
          .returning();

        threadState.set(key, updatedThread);
      }

      if (report.success) {
        for (const warning of report.data.warnings) {
          await tx.insert(continuityWarnings).values({
            id: createId("wrn"),
            projectId,
            chapterId: chapter.id,
            warningType: warning.warningType,
            severity: warning.severity,
            message: warning.message,
            relatedEntitiesJson: warning.relatedEntityNames,
            status: "open",
          });
        }
      }
    }
  });
}

export async function generateProjectPlan({
  userId,
  projectId,
  mode,
}: {
  userId: string;
  projectId: string;
  mode: "generate" | "regenerate";
}) {
  const db = getDb();
  const project = await getProjectForUser(projectId, userId);

  if (!project) {
    throw new Error("Project not found.");
  }

  const existingChapters = await getChaptersForProject(projectId);
  const generatedChapters = existingChapters.filter((chapter) => chapter.status !== "planned");
  const previousPlan = await getLatestPlanForProject(projectId);

  if (mode === "generate" && existingChapters.length > 0) {
    throw new Error("A plan already exists for this project.");
  }

  if (mode === "regenerate" && generatedChapters.length > 0) {
    throw new Error("Regenerate the plan before any chapters are drafted or generated.");
  }

  const prompt = buildPlannerPrompt(project);
  const { model, modelName } = resolveLanguageModel("planner");
  const startedAt = Date.now();

  try {
    const { output, totalUsage } = await generateText({
      model,
      temperature: 0.45,
      output: Output.object({ schema: planOutputSchema }),
      prompt,
    });

    const normalizedPlan = {
      ...output,
      chapters: normalizePlanChapters(output.chapters, project.targetChapterCount),
    };

    await db.transaction(async (tx) => {
      if (existingChapters.length > 0) {
        await tx.delete(chapters).where(eq(chapters.projectId, projectId));
        await tx.delete(projectPlans).where(eq(projectPlans.projectId, projectId));
        await tx.delete(plotThreads).where(eq(plotThreads.projectId, projectId));
        await tx.delete(storyEntities).where(eq(storyEntities.projectId, projectId));
      }

      const nextVersion = (previousPlan?.version ?? 0) + 1;

      await tx.insert(projectPlans).values({
        id: createId("pln"),
        projectId,
        synopsis: normalizedPlan.synopsis,
        actStructureJson: normalizedPlan.actStructure,
        pacingNotes: normalizedPlan.pacingNotes.join("\n"),
        version: nextVersion,
      });

      await tx.insert(chapters).values(
        normalizedPlan.chapters.map((chapter) => ({
          id: createId("chp"),
          projectId,
          chapterNumber: chapter.chapterNumber,
          title: chapter.title,
          outlineBeat: chapter.outlineBeat,
          targetLength: project.targetChapterLength,
          status: "planned",
          planDataJson: chapter,
        })),
      );

      if (normalizedPlan.characterSeeds.length > 0) {
        await tx.insert(storyEntities).values(
          normalizedPlan.characterSeeds.map((character) => ({
            id: createId("ent"),
            projectId,
            entityType: "character",
            name: character.name,
            canonicalDescription: character.canonicalDescription,
            metadataJson: {
              ...character,
              source: "plan",
            },
          })),
        );
      }

      if (normalizedPlan.worldRules.length > 0) {
        await tx.insert(storyEntities).values(
          normalizedPlan.worldRules.map((rule) => ({
            id: createId("ent"),
            projectId,
            entityType: rule.category,
            name: rule.name,
            canonicalDescription: rule.description,
            metadataJson: {
              source: "plan",
              importance: rule.importance,
            },
          })),
        );
      }

      if (normalizedPlan.plotThreads.length > 0) {
        await tx.insert(plotThreads).values(
          normalizedPlan.plotThreads.map((thread) => ({
            id: createId("thr"),
            projectId,
            title: thread.title,
            description: thread.description,
            status: "open",
            priority: thread.priority,
            metadataJson: {
              source: "plan",
              seedDescription: thread.description,
              seedStatus: "open",
              seedPriority: thread.priority,
              targetAct: thread.targetAct,
            },
          })),
        );
      }

      await tx
        .update(projects)
        .set({
          status: "planned",
          updatedAt: new Date(),
        })
        .where(eq(projects.id, projectId));
    });

    await insertGenerationRun({
      projectId,
      runType: "plan",
      modelName,
      promptVersion: "planner-v1",
      inputJson: {
        prompt,
      },
      outputJson: normalizedPlan,
      status: "completed",
      latencyMs: Date.now() - startedAt,
      usage: {
        inputTokens: totalUsage.inputTokens,
        outputTokens: totalUsage.outputTokens,
      },
    });

    return normalizedPlan;
  } catch (error) {
    await insertGenerationRun({
      projectId,
      runType: "plan",
      modelName,
      promptVersion: "planner-v1",
      inputJson: {
        prompt,
      },
      outputJson: {
        error: error instanceof Error ? error.message : "Unknown planner failure",
      },
      status: "failed",
      latencyMs: Date.now() - startedAt,
    });

    throw error;
  }
}

export async function generateChapterDraft({
  userId,
  chapterId,
}: {
  userId: string;
  chapterId: string;
}) {
  const db = getDb();
  const chapterWithProject = await getChapterForUser(chapterId, userId);

  if (!chapterWithProject) {
    throw new Error("Chapter not found.");
  }

  const { chapter, project } = chapterWithProject;
  const chapterRows = await getChaptersForProject(project.id);
  const previousChapter = chapterRows.find(
    (candidate) => candidate.chapterNumber === chapter.chapterNumber - 1,
  );

  if (
    chapter.status === "generated" &&
    chapterRows.some(
      (candidate) =>
        candidate.chapterNumber > chapter.chapterNumber && candidate.status === "generated",
    )
  ) {
    throw new Error(
      "Regenerate only the latest generated chapter to avoid invalidating later canon.",
    );
  }

  const contextPackage = await assembleContextPackage({
    projectId: project.id,
    chapterId: chapter.id,
  });

  const writer = resolveLanguageModel("writer");
  const writerPrompt = buildWriterPrompt(contextPackage);
  const writerStartedAt = Date.now();

  try {
    const writerResult = await generateText({
      model: writer.model,
      system: buildWriterSystemPrompt(),
      prompt: writerPrompt,
      temperature: 0.85,
    });

    const contentMarkdown = writerResult.text.startsWith("# ")
      ? writerResult.text.trim()
      : `# ${chapter.title}\n\n${writerResult.text.trim()}`;

    const existingDrafts = await db
      .select()
      .from(chapterDrafts)
      .where(eq(chapterDrafts.chapterId, chapter.id))
      .orderBy(desc(chapterDrafts.draftVersion));
    const nextDraftVersion = (existingDrafts[0]?.draftVersion ?? 0) + 1;

    await db.transaction(async (tx) => {
      await tx.insert(chapterDrafts).values({
        id: createId("drf"),
        chapterId: chapter.id,
        draftVersion: nextDraftVersion,
        contentMarkdown,
        modelName: writer.modelName,
        tokenUsageInput: writerResult.totalUsage.inputTokens ?? null,
        tokenUsageOutput: writerResult.totalUsage.outputTokens ?? null,
        costEstimate: serializeCostEstimate(),
        generationStatus: "completed",
      });

      await tx
        .update(chapters)
        .set({
          status: "drafted",
          contextPackageJson: contextPackage,
          updatedAt: new Date(),
        })
        .where(eq(chapters.id, chapter.id));
    });

    await insertGenerationRun({
      projectId: project.id,
      chapterId: chapter.id,
      runType: "chapter",
      modelName: writer.modelName,
      promptVersion: "writer-v1",
      inputJson: contextPackage,
      outputJson: {
        contentMarkdown,
      },
      status: "completed",
      latencyMs: Date.now() - writerStartedAt,
      usage: {
        inputTokens: writerResult.totalUsage.inputTokens,
        outputTokens: writerResult.totalUsage.outputTokens,
      },
    });

    const extractor = resolveLanguageModel("structured");
    const extractorPrompt = buildExtractorPrompt(contextPackage, contentMarkdown);
    const extractorStartedAt = Date.now();
    const extractorResult = await generateText({
      model: extractor.model,
      temperature: 0.1,
      output: Output.object({ schema: extractedStateSchema }),
      prompt: extractorPrompt,
    });
    const extractedState = extractedStateSchema.parse(extractorResult.output);

    await insertGenerationRun({
      projectId: project.id,
      chapterId: chapter.id,
      runType: "extraction",
      modelName: extractor.modelName,
      promptVersion: "extractor-v1",
      inputJson: {
        contextPackage,
        draftPreview: contentMarkdown.slice(0, 4000),
      },
      outputJson: extractedState,
      status: "completed",
      latencyMs: Date.now() - extractorStartedAt,
      usage: {
        inputTokens: extractorResult.totalUsage.inputTokens,
        outputTokens: extractorResult.totalUsage.outputTokens,
      },
    });

    const validator = resolveLanguageModel("structured");
    const validatorPrompt = buildValidatorPrompt({
      contextPackage,
      extractedState,
      draftMarkdown: contentMarkdown,
    });
    const validatorStartedAt = Date.now();
    const validatorResult = await generateText({
      model: validator.model,
      temperature: 0.1,
      output: Output.object({ schema: continuityReportSchema }),
      prompt: validatorPrompt,
    });

    const heuristicWarnings = collectHeuristicWarnings({
      contextPackage,
      extractedState,
      knownEntityNames: getKnownEntityNames(await getEntitiesForProject(project.id)),
      hasPreviousChapterGap:
        Boolean(previousChapter) && previousChapter?.status !== "generated",
    });

    const continuityReport = mergeContinuityReports(
      continuityReportSchema.parse(validatorResult.output),
      heuristicWarnings,
    );

    await insertGenerationRun({
      projectId: project.id,
      chapterId: chapter.id,
      runType: "validation",
      modelName: validator.modelName,
      promptVersion: "validator-v1",
      inputJson: {
        contextPackage,
        extractedState,
      },
      outputJson: continuityReport,
      status: "completed",
      latencyMs: Date.now() - validatorStartedAt,
      usage: {
        inputTokens: validatorResult.totalUsage.inputTokens,
        outputTokens: validatorResult.totalUsage.outputTokens,
      },
    });

    await db.transaction(async (tx) => {
      await tx
        .update(chapters)
        .set({
          status: "generated",
          summary: extractedState.chapterSummary,
          contextPackageJson: contextPackage,
          extractedStateJson: extractedState,
          continuityReportJson: continuityReport,
          updatedAt: new Date(),
        })
        .where(eq(chapters.id, chapter.id));

      await tx
        .update(projects)
        .set({
          status: "in_progress",
          updatedAt: new Date(),
        })
        .where(eq(projects.id, project.id));
    });

    await rebuildProjectDerivedState(project.id);

    return {
      contentMarkdown,
      continuityReport,
      extractedState,
      contextPackage,
    };
  } catch (error) {
    await insertGenerationRun({
      projectId: project.id,
      chapterId: chapter.id,
      runType: "chapter",
      modelName: writer.modelName,
      promptVersion: "writer-v1",
      inputJson: contextPackage,
      outputJson: {
        error: error instanceof Error ? error.message : "Unknown chapter generation failure",
      },
      status: "failed",
      latencyMs: Date.now() - writerStartedAt,
    });

    throw error;
  }
}

export async function validateStoredChapter({
  userId,
  chapterId,
}: {
  userId: string;
  chapterId: string;
}) {
  const db = getDb();
  const chapterWithProject = await getChapterForUser(chapterId, userId);

  if (!chapterWithProject) {
    throw new Error("Chapter not found.");
  }

  const { chapter, project } = chapterWithProject;
  const existingContext = contextPackageSchema.safeParse(chapter.contextPackageJson);
  const existingExtraction = extractedStateSchema.safeParse(chapter.extractedStateJson);

  if (!existingExtraction.success) {
    throw new Error("Generate the chapter before validating it.");
  }

  const contextPackage = existingContext.success
    ? existingContext.data
    : await assembleContextPackage({ projectId: project.id, chapterId: chapter.id });

  const latestDraft = await db
    .select()
    .from(chapterDrafts)
    .where(eq(chapterDrafts.chapterId, chapter.id))
    .orderBy(desc(chapterDrafts.draftVersion))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!latestDraft) {
    throw new Error("No draft exists for this chapter.");
  }

  const validator = resolveLanguageModel("structured");
  const validatorPrompt = buildValidatorPrompt({
    contextPackage,
    extractedState: existingExtraction.data,
    draftMarkdown: latestDraft.contentMarkdown,
  });
  const startedAt = Date.now();

  const validatorResult = await generateText({
    model: validator.model,
    temperature: 0.1,
    output: Output.object({ schema: continuityReportSchema }),
    prompt: validatorPrompt,
  });

  const continuityReport = mergeContinuityReports(
    continuityReportSchema.parse(validatorResult.output),
    collectHeuristicWarnings({
      contextPackage,
      extractedState: existingExtraction.data,
      knownEntityNames: getKnownEntityNames(await getEntitiesForProject(project.id)),
      hasPreviousChapterGap: false,
    }),
  );

  await db
    .update(chapters)
    .set({
      continuityReportJson: continuityReport,
      contextPackageJson: contextPackage,
      updatedAt: new Date(),
    })
    .where(eq(chapters.id, chapter.id));

  await insertGenerationRun({
    projectId: project.id,
    chapterId: chapter.id,
    runType: "validation",
    modelName: validator.modelName,
    promptVersion: "validator-v1",
    inputJson: {
      contextPackage,
      extractedState: existingExtraction.data,
    },
    outputJson: continuityReport,
    status: "completed",
    latencyMs: Date.now() - startedAt,
    usage: {
      inputTokens: validatorResult.totalUsage.inputTokens,
      outputTokens: validatorResult.totalUsage.outputTokens,
    },
  });

  await rebuildProjectDerivedState(project.id);

  return continuityReport;
}
