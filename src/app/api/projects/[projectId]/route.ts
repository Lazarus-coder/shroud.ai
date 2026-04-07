import {
  deleteProjectForUser,
  getProjectWorkspaceSnapshot,
  projectUpdateSchema,
  updateProjectForUser,
} from "@/lib/projects/repository";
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

    return jsonOk(snapshot);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to load project.", 400);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Params },
) {
  try {
    const user = await requireApiUser();
    const { projectId } = await params;
    const body = await request.json().catch(() => null);
    const parsed = projectUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError("Invalid project update.", 400, parsed.error.flatten());
    }

    const project = await updateProjectForUser(projectId, user.id, parsed.data);

    if (!project) {
      return jsonError("Project not found.", 404);
    }

    return jsonOk({ project });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to update project.", 400);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Params },
) {
  try {
    const user = await requireApiUser();
    const { projectId } = await params;
    const deleted = await deleteProjectForUser(projectId, user.id);

    if (!deleted) {
      return jsonError("Project not found.", 404);
    }

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to delete project.", 400);
  }
}
