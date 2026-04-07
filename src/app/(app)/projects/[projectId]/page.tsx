import { notFound } from "next/navigation";

import { ProjectWorkspace } from "@/components/workspace/project-workspace";
import { requireSession } from "@/lib/auth/session";
import { getProjectWorkspaceSnapshot, listProjectsForUser } from "@/lib/projects/repository";

type Params = Promise<{ projectId: string }>;
type SearchParams = Promise<{ chapter?: string }>;

export default async function ProjectWorkspacePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const session = await requireSession();
  const { projectId } = await params;
  const resolvedSearchParams = await searchParams;

  const [snapshot, projectList] = await Promise.all([
    getProjectWorkspaceSnapshot(projectId, session.user.id),
    listProjectsForUser(session.user.id),
  ]);

  if (!snapshot) {
    notFound();
  }

  return (
    <ProjectWorkspace
      snapshot={snapshot}
      projectList={projectList}
      selectedChapterId={resolvedSearchParams.chapter}
    />
  );
}
