import { z } from "zod";

export const actSchema = z.object({
  actNumber: z.number().int().min(1),
  title: z.string().min(1),
  purpose: z.string().min(1),
  startChapter: z.number().int().min(1),
  endChapter: z.number().int().min(1),
  turningPoints: z.array(z.string().min(1)).min(1),
});

export const chapterPlanSchema = z.object({
  chapterNumber: z.number().int().min(1),
  actNumber: z.number().int().min(1),
  title: z.string().min(1),
  outlineBeat: z.string().min(1),
  objective: z.string().min(1),
  conflict: z.string().min(1),
  keyCharacters: z.array(z.string().min(1)).default([]),
  expectedStateChanges: z.array(z.string().min(1)).default([]),
});

export const characterSeedSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  canonicalDescription: z.string().min(1),
  physicalState: z.string().min(1),
  emotionalBaseline: z.string().min(1),
  goals: z.string().min(1),
  relationships: z.record(z.string(), z.string()).default({}),
});

export const worldRuleSchema = z.object({
  name: z.string().min(1),
  category: z.enum(["rule", "location", "item", "organization", "concept"]),
  description: z.string().min(1),
  importance: z.enum(["low", "medium", "high"]),
});

export const plotThreadSeedSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  priority: z.number().int().min(1).max(3),
  targetAct: z.number().int().min(1).optional(),
});

export const planOutputSchema = z.object({
  storyBrief: z.string().min(1),
  synopsis: z.string().min(1),
  pacingNotes: z.array(z.string().min(1)).min(3).max(10),
  actStructure: z.array(actSchema).min(1),
  chapters: z.array(chapterPlanSchema).min(1),
  characterSeeds: z.array(characterSeedSchema).min(1),
  worldRules: z.array(worldRuleSchema).min(1),
  plotThreads: z.array(plotThreadSeedSchema).default([]),
  storyBibleNotes: z.array(z.string().min(1)).default([]),
});

export const contextCharacterSchema = z.object({
  name: z.string().min(1),
  role: z.string().optional(),
  canonicalDescription: z.string().min(1),
  latestState: z
    .object({
      physicalState: z.string().min(1),
      emotionalState: z.string().min(1),
      goals: z.string().min(1),
      locationName: z.string().optional(),
      stateSummary: z.string().min(1),
    })
    .nullable(),
});

export const contextThreadSchema = z.object({
  title: z.string().min(1),
  status: z.string().min(1),
  description: z.string().min(1),
  priority: z.number().int().min(1).max(3),
});

export const contextRuleSchema = z.object({
  name: z.string().min(1),
  entityType: z.string().min(1),
  canonicalDescription: z.string().min(1),
});

export const contextPackageSchema = z.object({
  chapterId: z.string().min(1),
  chapterNumber: z.number().int().min(1),
  chapterTitle: z.string().min(1),
  chapterObjective: z.string().min(1),
  chapterConflict: z.string().min(1),
  outlineBeat: z.string().min(1),
  styleGuidance: z.string().min(1),
  storyBrief: z.string().min(1),
  actContext: actSchema.nullable(),
  recentChapterRecaps: z.array(
    z.object({
      chapterNumber: z.number().int().min(1),
      title: z.string().min(1),
      summary: z.string().min(1),
    }),
  ),
  relevantCharacters: z.array(contextCharacterSchema),
  relevantWorldRules: z.array(contextRuleSchema),
  openPlotThreads: z.array(contextThreadSchema),
  continuityFocus: z.array(z.string().min(1)),
});

export const extractedEventSchema = z.object({
  eventType: z.string().min(1),
  description: z.string().min(1),
  involvedEntityNames: z.array(z.string().min(1)).default([]),
  importance: z.enum(["low", "medium", "high"]).default("medium"),
  order: z.number().int().min(1),
});

export const characterStateChangeSchema = z.object({
  characterName: z.string().min(1),
  physicalState: z.string().min(1),
  emotionalState: z.string().min(1),
  goals: z.string().min(1),
  locationName: z.string().optional(),
  inventory: z.array(z.string().min(1)).default([]),
  relationships: z.record(z.string(), z.string()).default({}),
  secretsKnown: z.array(z.string().min(1)).default([]),
  stateSummary: z.string().min(1),
});

export const newEntitySchema = z.object({
  entityType: z.enum(["character", "location", "item", "organization", "rule", "concept"]),
  name: z.string().min(1),
  canonicalDescription: z.string().min(1),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
});

export const plotThreadChangeSchema = z.object({
  title: z.string().min(1),
  action: z.enum(["open", "update", "resolve", "abandon"]),
  status: z.enum(["open", "active", "resolved", "abandoned"]),
  description: z.string().min(1),
  priority: z.number().int().min(1).max(3).default(2),
});

export const extractedStateSchema = z.object({
  chapterSummary: z.string().min(1),
  events: z.array(extractedEventSchema).default([]),
  characterStateChanges: z.array(characterStateChangeSchema).default([]),
  newEntities: z.array(newEntitySchema).default([]),
  plotThreadChanges: z.array(plotThreadChangeSchema).default([]),
  timelineUpdates: z.array(z.string().min(1)).default([]),
  continuityFacts: z.array(z.string().min(1)).default([]),
});

export const continuityWarningSchema = z.object({
  warningType: z.string().min(1),
  severity: z.enum(["blocking", "warning", "info"]),
  message: z.string().min(1),
  relatedEntityNames: z.array(z.string().min(1)).default([]),
});

export const continuityReportSchema = z.object({
  summary: z.string().min(1),
  warnings: z.array(continuityWarningSchema).default([]),
});

export type StoryPlanOutput = z.infer<typeof planOutputSchema>;
export type StoryAct = z.infer<typeof actSchema>;
export type ChapterPlan = z.infer<typeof chapterPlanSchema>;
export type CharacterSeed = z.infer<typeof characterSeedSchema>;
export type ContextPackage = z.infer<typeof contextPackageSchema>;
export type ExtractedState = z.infer<typeof extractedStateSchema>;
export type ContinuityReport = z.infer<typeof continuityReportSchema>;
export type ContinuityWarning = z.infer<typeof continuityWarningSchema>;
