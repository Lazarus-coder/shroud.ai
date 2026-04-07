import { validateStoredChapter } from "@/lib/orchestration/pipeline";
import { requireApiUser } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/utils/api";

type Params = Promise<{ chapterId: string }>;

export async function POST(
  _request: Request,
  { params }: { params: Params },
) {
  try {
    const user = await requireApiUser();
    const { chapterId } = await params;
    const continuityReport = await validateStoredChapter({
      userId: user.id,
      chapterId,
    });

    return jsonOk({ continuityReport });
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to validate chapter continuity.",
      400,
    );
  }
}
