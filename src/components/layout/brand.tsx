import { cn } from "@/lib/utils";

/** Ideiglenes szóvédjegy, amíg nincs logó. */
export function Brand({ className }: { className?: string }) {
  return <span className={cn("text-lg font-bold tracking-tight", className)}>Worklio</span>;
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-secondary px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wider text-secondary-foreground",
        className,
      )}
    >
      DEMÓ
    </span>
  );
}
