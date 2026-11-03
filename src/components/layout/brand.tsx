import { ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-lg font-semibold tracking-tight", className)}>
      <ClipboardCheck className="size-5" aria-hidden />
      Worklio
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-amber-300 px-1.5 py-0.5 text-[0.7rem] font-bold tracking-wide text-amber-950",
        className,
      )}
    >
      DEMÓ
    </span>
  );
}
