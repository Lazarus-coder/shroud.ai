"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/button";

export function UserMenu({
  name,
}: {
  name: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">Studio access</p>
      </div>
      <Button
        type="button"
        variant="outline"
        className="border-border/60 bg-background/80"
        onClick={() => signOut({ redirectTo: "/" })}
      >
        <LogOut className="size-4" />
        Sign out
      </Button>
    </div>
  );
}
