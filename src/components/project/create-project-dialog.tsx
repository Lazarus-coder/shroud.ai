"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const defaultFormState = {
  title: "",
  premise: "",
  worldSetting: "",
  background: "",
  styleGuide: "",
  targetChapterCount: "12",
  targetChapterLength: "1800",
};

export function CreateProjectDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [formState, setFormState] = useState(defaultFormState);

  function updateField<Key extends keyof typeof defaultFormState>(
    key: Key,
    value: (typeof defaultFormState)[Key],
  ) {
    setFormState((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsPending(true);

    startTransition(() => {
      void (async () => {
        try {
          const response = await fetch("/api/projects", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ...formState,
              targetChapterCount: Number(formState.targetChapterCount),
              targetChapterLength: Number(formState.targetChapterLength),
            }),
          });

          const payload = await response.json().catch(() => ({}));

          if (!response.ok) {
            throw new Error(payload.error ?? "Unable to create project.");
          }

          toast.success("Project created.");
          setOpen(false);
          setFormState(defaultFormState);
          router.push(`/projects/${payload.project.id}`);
          router.refresh();
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Unable to create project.");
        } finally {
          setIsPending(false);
        }
      })();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Create Project</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-3xl">New fiction project</DialogTitle>
          <DialogDescription>
            Capture your canon up front so the generation pipeline has stable material to retrieve.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={formState.title}
              onChange={(event) => updateField("title", event.target.value)}
              placeholder="The Lantern Archive"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="premise">Premise / outline</Label>
            <Textarea
              id="premise"
              value={formState.premise}
              onChange={(event) => updateField("premise", event.target.value)}
              rows={4}
              placeholder="A disgraced archivist finds a ledger that predicts disappearances before they happen..."
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="world-setting">World setting</Label>
            <Textarea
              id="world-setting"
              value={formState.worldSetting}
              onChange={(event) => updateField("worldSetting", event.target.value)}
              rows={4}
              placeholder="Fog-heavy harbor city, cathedral archives, strict guild politics, occult bookkeeping..."
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="background">Background / themes</Label>
            <Textarea
              id="background"
              value={formState.background}
              onChange={(event) => updateField("background", event.target.value)}
              rows={4}
              placeholder="Themes of memory, debt, family myth, and the moral cost of preserving truth."
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="style-guide">Writing style</Label>
            <Textarea
              id="style-guide"
              value={formState.styleGuide}
              onChange={(event) => updateField("styleGuide", event.target.value)}
              rows={3}
              placeholder="Atmospheric literary fantasy with sharp dialogue, slow-burn dread, and tactile sensory detail."
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="chapter-count">Target chapter count</Label>
              <Input
                id="chapter-count"
                type="number"
                min={1}
                max={40}
                value={formState.targetChapterCount}
                onChange={(event) => updateField("targetChapterCount", event.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="chapter-length">Target chapter length</Label>
              <Input
                id="chapter-length"
                type="number"
                min={500}
                max={6000}
                value={formState.targetChapterLength}
                onChange={(event) => updateField("targetChapterLength", event.target.value)}
                required
              />
            </div>
          </div>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Creating..." : "Create project"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
