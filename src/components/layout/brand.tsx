import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight", className)}>
      <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground">
        W
      </span>
      worklio
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-primary px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wider text-primary-foreground",
        className,
      )}
    >
      DEMÓ
    </span>
  );
}
