"use client";

import { Toaster } from "sonner";

import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={120}>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          classNames: {
            toast:
              "border border-border/60 bg-card/95 text-card-foreground shadow-xl backdrop-blur",
          },
        }}
      />
    </TooltipProvider>
  );
}
