"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function ApiActionButton({
  endpoint,
  label,
  pendingLabel,
  successMessage,
  variant = "default",
}: {
  endpoint: string;
  label: string;
  pendingLabel: string;
  successMessage: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
}) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  return (
    <Button
      variant={variant}
      disabled={isPending}
      onClick={() => {
        setIsPending(true);
        startTransition(() => {
          void (async () => {
            try {
              const response = await fetch(endpoint, { method: "POST" });
              const payload = await response.json().catch(() => ({}));

              if (!response.ok) {
                throw new Error(payload.error ?? "The action could not be completed.");
              }

              toast.success(successMessage);
              router.refresh();
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "The action could not be completed.",
              );
            } finally {
              setIsPending(false);
            }
          })();
        });
      }}
    >
      {isPending ? pendingLabel : label}
    </Button>
  );
}
