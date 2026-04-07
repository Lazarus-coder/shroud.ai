import { getProjectWorkspaceSnapshot } from "@/lib/projects/repository";
import { buildManuscriptExport } from "@/lib/export/manuscript";
import { requireApiUser } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/utils/api";

type Params = Promise<{ projectId: string }>;

export async function POST(
  _request: Request,
  { params }: { params: Params },
) {
  try {
    const user = await requireApiUser();
    const { projectId } = await params;
    const snapshot = await getProjectWorkspaceSnapshot(projectId, user.id);

    if (!snapshot) {
      return jsonError("Project not found.", 404);
    }

    const draftMap = new Map(
      snapshot.chapters
        .filter((chapter) => chapter.latestDraft)
        .map((chapter) => [chapter.id, chapter.latestDraft!]),
    );

    const exportResult = await buildManuscriptExport({
      project: snapshot.project,
      chapters: snapshot.chapters,
      draftsByChapterId: draftMap,
      format: "markdown",
    });

    return jsonOk(exportResult);
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to export markdown manuscript.",
      400,
    );
  }
}
