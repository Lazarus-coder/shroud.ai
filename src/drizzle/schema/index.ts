import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const projects = pgTable(
  "projects",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    premise: text("premise").notNull(),
    worldSetting: text("world_setting").notNull(),
    background: text("background").notNull(),
    styleGuide: text("style_guide").notNull(),
    targetChapterCount: integer("target_chapter_count").notNull(),
    targetChapterLength: integer("target_chapter_length").notNull(),
    status: text("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("projects_user_id_idx").on(table.userId)],
);

export const projectPlans = pgTable(
  "project_plans",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    synopsis: text("synopsis").notNull(),
    actStructureJson: jsonb("act_structure_json").$type<unknown>().notNull(),
    pacingNotes: text("pacing_notes").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("project_plans_project_id_idx").on(table.projectId)],
);

export const chapters = pgTable(
  "chapters",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    chapterNumber: integer("chapter_number").notNull(),
    title: text("title").notNull(),
    outlineBeat: text("outline_beat").notNull(),
    targetLength: integer("target_length").notNull(),
    status: text("status").notNull().default("planned"),
    summary: text("summary"),
    planDataJson: jsonb("plan_data_json").$type<unknown>(),
    contextPackageJson: jsonb("context_package_json").$type<unknown>(),
    extractedStateJson: jsonb("extracted_state_json").$type<unknown>(),
    continuityReportJson: jsonb("continuity_report_json").$type<unknown>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("chapters_project_id_idx").on(table.projectId),
    uniqueIndex("chapters_project_id_number_unique").on(
      table.projectId,
      table.chapterNumber,
    ),
  ],
);

export const chapterDrafts = pgTable(
  "chapter_drafts",
  {
    id: text("id").primaryKey(),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    draftVersion: integer("draft_version").notNull(),
    contentMarkdown: text("content_markdown").notNull(),
    modelName: text("model_name").notNull(),
    tokenUsageInput: integer("token_usage_input"),
    tokenUsageOutput: integer("token_usage_output"),
    costEstimate: text("cost_estimate"),
    generationStatus: text("generation_status").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("chapter_drafts_chapter_id_idx").on(table.chapterId),
    uniqueIndex("chapter_drafts_chapter_id_version_unique").on(
      table.chapterId,
      table.draftVersion,
    ),
  ],
);

export const storyEntities = pgTable(
  "story_entities",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    entityType: text("entity_type").notNull(),
    name: text("name").notNull(),
    canonicalDescription: text("canonical_description").notNull(),
    metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("story_entities_project_id_idx").on(table.projectId),
    uniqueIndex("story_entities_project_type_name_unique").on(
      table.projectId,
      table.entityType,
      table.name,
    ),
  ],
);

export const characterStates = pgTable(
  "character_states",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    characterEntityId: text("character_entity_id")
      .notNull()
      .references(() => storyEntities.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    physicalState: text("physical_state").notNull(),
    emotionalState: text("emotional_state").notNull(),
    goals: text("goals").notNull(),
    relationshipsJson: jsonb("relationships_json").$type<Record<string, unknown>>(),
    secretsKnownJson: jsonb("secrets_known_json").$type<unknown[]>(),
    locationEntityId: text("location_entity_id").references(() => storyEntities.id, {
      onDelete: "set null",
    }),
    inventoryJson: jsonb("inventory_json").$type<unknown[]>(),
    stateSummary: text("state_summary").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("character_states_project_id_idx").on(table.projectId),
    index("character_states_chapter_id_idx").on(table.chapterId),
  ],
);

export const plotThreads = pgTable(
  "plot_threads",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull(),
    introducedInChapterId: text("introduced_in_chapter_id").references(() => chapters.id, {
      onDelete: "set null",
    }),
    resolvedInChapterId: text("resolved_in_chapter_id").references(() => chapters.id, {
      onDelete: "set null",
    }),
    priority: integer("priority").notNull().default(2),
    metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("plot_threads_project_id_idx").on(table.projectId),
    uniqueIndex("plot_threads_project_title_unique").on(table.projectId, table.title),
  ],
);

export const chapterEvents = pgTable(
  "chapter_events",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    description: text("description").notNull(),
    involvedEntitiesJson: jsonb("involved_entities_json").$type<unknown[]>(),
    eventOrder: integer("event_order").notNull(),
    metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("chapter_events_project_id_idx").on(table.projectId),
    index("chapter_events_chapter_id_idx").on(table.chapterId),
  ],
);

export const continuityWarnings = pgTable(
  "continuity_warnings",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    warningType: text("warning_type").notNull(),
    severity: text("severity").notNull(),
    message: text("message").notNull(),
    relatedEntitiesJson: jsonb("related_entities_json").$type<unknown[]>(),
    status: text("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("continuity_warnings_project_id_idx").on(table.projectId),
    index("continuity_warnings_chapter_id_idx").on(table.chapterId),
  ],
);

export const generationRuns = pgTable(
  "generation_runs",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id").references(() => chapters.id, {
      onDelete: "set null",
    }),
    runType: text("run_type").notNull(),
    modelName: text("model_name").notNull(),
    promptVersion: text("prompt_version").notNull(),
    inputJson: jsonb("input_json").$type<unknown>(),
    outputJson: jsonb("output_json").$type<unknown>(),
    status: text("status").notNull(),
    latencyMs: integer("latency_ms"),
    tokenUsageInput: integer("token_usage_input"),
    tokenUsageOutput: integer("token_usage_output"),
    costEstimate: text("cost_estimate"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("generation_runs_project_id_idx").on(table.projectId),
    index("generation_runs_chapter_id_idx").on(table.chapterId),
  ],
);

export const schema = {
  users,
  projects,
  projectPlans,
  chapters,
  chapterDrafts,
  storyEntities,
  characterStates,
  plotThreads,
  chapterEvents,
  continuityWarnings,
  generationRuns,
};
