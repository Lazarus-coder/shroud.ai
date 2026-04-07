import { generateChapterDraft } from "@/lib/orchestration/pipeline";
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
    const result = await generateChapterDraft({
      userId: user.id,
      chapterId,
    });

    return jsonOk(result);
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to regenerate chapter draft.",
      400,
    );
  }
}
