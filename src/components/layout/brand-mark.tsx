import Link from "next/link";

import { cn } from "@/lib/utils";

export function BrandMark({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-3", className)}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/70 bg-background/70 text-lg font-semibold text-foreground shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5">
        S
      </span>
      <span className="flex flex-col">
        <span className="font-heading text-xl tracking-[0.18em] text-foreground uppercase">
          Shroud
        </span>
        <span className="text-xs tracking-[0.24em] text-muted-foreground uppercase">
          Fiction Studio
        </span>
      </span>
    </Link>
  );
}
