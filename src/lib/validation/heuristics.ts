import type {
  ContextPackage,
  ContinuityReport,
  ContinuityWarning,
  ExtractedState,
} from "@/lib/orchestration/schemas";

type HeuristicWarningInput = {
  contextPackage: ContextPackage;
  extractedState: ExtractedState;
  knownEntityNames: string[];
  hasPreviousChapterGap: boolean;
};

export function collectHeuristicWarnings({
  contextPackage,
  extractedState,
  knownEntityNames,
  hasPreviousChapterGap,
}: HeuristicWarningInput): ContinuityWarning[] {
  const warnings: ContinuityWarning[] = [];
  const known = new Set(knownEntityNames.map((name) => name.toLowerCase()));
  const newlyCreated = new Set(
    extractedState.newEntities.map((entity) => entity.name.toLowerCase()),
  );

  if (hasPreviousChapterGap) {
    warnings.push({
      warningType: "generation_order",
      severity: "warning",
      message:
        "This chapter was generated before the previous chapter was finalized, so continuity drift is more likely.",
      relatedEntityNames: [],
    });
  }

  for (const change of extractedState.characterStateChanges) {
    const characterName = change.characterName.toLowerCase();
    if (!known.has(characterName) && !newlyCreated.has(characterName)) {
      warnings.push({
        warningType: "unknown_character",
        severity: "warning",
        message: `Character "${change.characterName}" changes state without an existing canon record.`,
        relatedEntityNames: [change.characterName],
      });
    }
  }

  if (extractedState.chapterSummary.length < 120) {
    warnings.push({
      warningType: "thin_summary",
      severity: "info",
      message:
        "The extracted chapter summary is unusually short, which can make later retrieval less reliable.",
      relatedEntityNames: [],
    });
  }

  if (contextPackage.openPlotThreads.length === 0 && extractedState.plotThreadChanges.length === 0) {
    warnings.push({
      warningType: "low_thread_pressure",
      severity: "info",
      message:
        "No open plot threads were carried forward or updated in this chapter. Review pacing if the story feels static.",
      relatedEntityNames: [],
    });
  }

  return warnings;
}

export function mergeContinuityReports(
  modelReport: ContinuityReport,
  heuristicWarnings: ContinuityWarning[],
) {
  const warnings = [...modelReport.warnings];
  const seen = new Set(warnings.map((warning) => warning.message.toLowerCase()));

  for (const warning of heuristicWarnings) {
    const key = warning.message.toLowerCase();
    if (!seen.has(key)) {
      warnings.push(warning);
      seen.add(key);
    }
  }

  return {
    summary:
      warnings.length > 0
        ? `${warnings.length} continuity item${warnings.length === 1 ? "" : "s"} detected.`
        : "No significant continuity issues detected in the current pass.",
    warnings,
  } satisfies ContinuityReport;
}
