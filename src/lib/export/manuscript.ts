import "server-only";

import { put } from "@vercel/blob";

import type { chapters, chapterDrafts, projects } from "@/drizzle/schema";
import { getServerEnv } from "@/lib/env";
import { sanitizeFilename } from "@/lib/utils/strings";

type ProjectRecord = typeof projects.$inferSelect;
type ChapterRecord = typeof chapters.$inferSelect;
type ChapterDraftRecord = typeof chapterDrafts.$inferSelect;

export type ManuscriptExport = {
  filename: string;
  content: string;
  blobUrl?: string;
};

export async function buildManuscriptExport({
  project,
  chapters,
  draftsByChapterId,
  format,
}: {
  project: ProjectRecord;
  chapters: ChapterRecord[];
  draftsByChapterId: Map<string, ChapterDraftRecord>;
  format: "markdown" | "txt";
}): Promise<ManuscriptExport> {
  const filename = `${sanitizeFilename(project.title)}.${format === "markdown" ? "md" : "txt"}`;
  const content = chapters
    .map((chapter) => {
      const draft = draftsByChapterId.get(chapter.id);
      if (!draft) {
        return "";
      }

      if (format === "markdown") {
        return draft.contentMarkdown.trim();
      }

      return draft.contentMarkdown
        .replace(/^#\s+/gm, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    })
    .filter(Boolean)
    .join("\n\n");

  const env = getServerEnv();

  if (!env.BLOB_READ_WRITE_TOKEN) {
    return {
      filename,
      content,
    };
  }

  const blob = await put(filename, content, {
    access: "public",
    contentType: format === "markdown" ? "text/markdown" : "text/plain",
    addRandomSuffix: true,
  });

  return {
    filename,
    content,
    blobUrl: blob.url,
  };
}
