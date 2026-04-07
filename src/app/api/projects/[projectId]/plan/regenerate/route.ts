import { generateProjectPlan } from "@/lib/orchestration/pipeline";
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
    const plan = await generateProjectPlan({
      userId: user.id,
      projectId,
      mode: "regenerate",
    });

    return jsonOk({ plan });
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to regenerate project plan.",
      400,
    );
  }
}
