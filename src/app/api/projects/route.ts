import {
  createProjectForUser,
  listProjectsForUser,
  projectInputSchema,
} from "@/lib/projects/repository";
import { requireApiUser } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/utils/api";

export async function GET() {
  try {
    const user = await requireApiUser();
    const projects = await listProjectsForUser(user.id);
    return jsonOk({ projects });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to load projects.", 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await request.json().catch(() => null);
    const parsed = projectInputSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError("Invalid project payload.", 400, parsed.error.flatten());
    }

    const project = await createProjectForUser(user.id, parsed.data);
    return jsonOk({ project }, { status: 201 });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to create project.", 400);
  }
}
