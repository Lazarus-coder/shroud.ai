import type { ContextPackage, ExtractedState } from "@/lib/orchestration/schemas";

type ProjectPromptInput = {
  title: string;
  premise: string;
  worldSetting: string;
  background: string;
  styleGuide: string;
  targetChapterCount: number;
  targetChapterLength: number;
};

export function buildPlannerPrompt(input: ProjectPromptInput) {
  return `
You are the planning engine for a continuity-first fiction studio.

Create a long-form fiction plan for this project:
- Title: ${input.title}
- Premise: ${input.premise}
- World setting: ${input.worldSetting}
- Background and themes: ${input.background}
- Style guidance: ${input.styleGuide}
- Target chapter count: ${input.targetChapterCount}
- Target chapter length: ${input.targetChapterLength} words

Requirements:
- Return a structurally coherent, achievable plan for exactly ${input.targetChapterCount} chapters.
- Keep the world rules and character seeds inspectable.
- Prefer compact, reusable canon over decorative prose.
- Make the outline sequential and cumulative so later chapters can retrieve only relevant state.
- Seed a small set of meaningful plot threads with explicit payoff potential.
`.trim();
}

export function buildWriterSystemPrompt() {
  return `
You are the chapter writer in a continuity-first fiction generation pipeline.

The database-backed canon is the source of truth. Obey the supplied context package.
Do not invent major canon changes unless the chapter objective clearly requires them.
Write polished prose in Markdown with a single H1 chapter heading followed by the chapter body.
Keep continuity, emotional causality, and scene transitions coherent.
`.trim();
}

export function buildWriterPrompt(contextPackage: ContextPackage) {
  return `
Write chapter ${contextPackage.chapterNumber}: "${contextPackage.chapterTitle}".

Context package:
${JSON.stringify(contextPackage, null, 2)}

Requirements:
- Output only the chapter draft in Markdown.
- Start with "# ${contextPackage.chapterTitle}".
- Aim for a strong narrative flow, not a bulleted summary.
- Resolve the chapter objective while preserving open plot tension for future chapters.
- Respect every listed continuity focus point.
`.trim();
}

export function buildExtractorPrompt(contextPackage: ContextPackage, draftMarkdown: string) {
  return `
Read the chapter draft and extract only meaningful canon updates.

Context package:
${JSON.stringify(contextPackage, null, 2)}

Draft:
${draftMarkdown}

Rules:
- Output structured JSON only.
- Capture important state changes, not every trivial motion.
- Prefer stable, reusable facts over interpretive commentary.
- If a character does not materially change, omit them from the state changes list.
`.trim();
}

export function buildValidatorPrompt({
  contextPackage,
  extractedState,
  draftMarkdown,
}: {
  contextPackage: ContextPackage;
  extractedState: ExtractedState;
  draftMarkdown: string;
}) {
  return `
Compare the draft against the supplied canon context and extracted state.

Context package:
${JSON.stringify(contextPackage, null, 2)}

Extracted state:
${JSON.stringify(extractedState, null, 2)}

Draft:
${draftMarkdown}

Return structured warnings only.

Severity guidance:
- blocking: direct contradiction with existing canon or timeline logic
- warning: likely continuity risk that should be reviewed
- info: soft concern, ambiguity, or follow-up opportunity
`.trim();
}
