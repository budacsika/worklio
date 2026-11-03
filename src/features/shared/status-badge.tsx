import { JOB_STATUS_LABELS, type JobStatus } from "@/domain/job";
import { cn } from "@/lib/utils";

export const STATUS_STYLES: Record<JobStatus, string> = {
  draft: "bg-zinc-200 text-zinc-700",
  scheduled: "bg-violet-200 text-violet-900",
  in_progress: "bg-primary text-primary-foreground",
  completed: "bg-emerald-600 text-white",
  cancelled: "bg-rose-200 text-rose-900",
  closed: "bg-zinc-800 text-zinc-100",
  expired: "bg-zinc-800 text-zinc-100",
};

export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  return (
    <span
      data-testid="job-status"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        STATUS_STYLES[status],
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full bg-current", status === "in_progress" && "pulse-dot")} />
      {JOB_STATUS_LABELS[status]}
    </span>
  );
}
