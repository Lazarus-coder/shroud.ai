import { getProjectWorkspaceSnapshot } from "@/lib/projects/repository";
import { requireApiUser } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/utils/api";

type Params = Promise<{ projectId: string }>;

export async function GET(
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

    return jsonOk({ warnings: snapshot.continuityWarnings });
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load continuity warnings.",
      400,
    );
  }
}
