"use client";

import { startTransition, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

async function triggerExport(endpoint: string) {
  const response = await fetch(endpoint, { method: "POST" });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error ?? "The export failed.");
  }

  if (payload.blobUrl) {
    window.open(payload.blobUrl, "_blank", "noopener,noreferrer");
    return;
  }

  const content = typeof payload.content === "string" ? payload.content : "";
  const filename = typeof payload.filename === "string" ? payload.filename : "manuscript.txt";
  const blob = new Blob([content], {
    type: filename.endsWith(".md") ? "text/markdown" : "text/plain",
  });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(objectUrl);
}

export function ExportButtons({ projectId }: { projectId: string }) {
  const [pendingTarget, setPendingTarget] = useState<"markdown" | "txt" | null>(null);

  const exportMarkdown = () => {
    setPendingTarget("markdown");
    startTransition(() => {
      void triggerExport(`/api/projects/${projectId}/export/markdown`)
        .then(() => toast.success("Markdown export ready."))
        .catch((error) =>
          toast.error(error instanceof Error ? error.message : "Markdown export failed."),
        )
        .finally(() => setPendingTarget(null));
    });
  };

  const exportTxt = () => {
    setPendingTarget("txt");
    startTransition(() => {
      void triggerExport(`/api/projects/${projectId}/export/txt`)
        .then(() => toast.success("Text export ready."))
        .catch((error) =>
          toast.error(error instanceof Error ? error.message : "Text export failed."),
        )
        .finally(() => setPendingTarget(null));
    });
  };

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="outline"
        className="border-border/60 bg-background/80"
        disabled={pendingTarget !== null}
        onClick={exportMarkdown}
      >
        {pendingTarget === "markdown" ? "Exporting..." : "Export Markdown"}
      </Button>
      <Button
        variant="outline"
        className="border-border/60 bg-background/80"
        disabled={pendingTarget !== null}
        onClick={exportTxt}
      >
        {pendingTarget === "txt" ? "Exporting..." : "Export TXT"}
      </Button>
    </div>
  );
}
