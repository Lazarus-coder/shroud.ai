import { eq } from "drizzle-orm";
import { z } from "zod";

import { chapters } from "@/drizzle/schema";
import { getDb } from "@/lib/db";
import { getChapterForUser } from "@/lib/projects/repository";
import { requireApiUser } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/utils/api";

const chapterUpdateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  outlineBeat: z.string().min(10).max(5000).optional(),
  summary: z.string().min(10).max(5000).optional(),
  status: z.enum(["planned", "drafted", "generated"]).optional(),
});

type Params = Promise<{ chapterId: string }>;

export async function GET(
  _request: Request,
  { params }: { params: Params },
) {
  try {
    const user = await requireApiUser();
    const { chapterId } = await params;
    const chapter = await getChapterForUser(chapterId, user.id);

    if (!chapter) {
      return jsonError("Chapter not found.", 404);
    }

    return jsonOk(chapter);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to load chapter.", 400);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Params },
) {
  try {
    const user = await requireApiUser();
    const { chapterId } = await params;
    const chapter = await getChapterForUser(chapterId, user.id);

    if (!chapter) {
      return jsonError("Chapter not found.", 404);
    }

    const body = await request.json().catch(() => null);
    const parsed = chapterUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError("Invalid chapter update.", 400, parsed.error.flatten());
    }

    const db = getDb();
    const [updatedChapter] = await db
      .update(chapters)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(chapters.id, chapterId))
      .returning();

    return jsonOk({ chapter: updatedChapter });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to update chapter.", 400);
  }
}
