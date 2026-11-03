import { JOB_STATUS_LABELS, type JobStatus } from "@/domain/job";
import { cn } from "@/lib/utils";

export const STATUS_STYLES: Record<JobStatus, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-300",
  scheduled: "bg-sky-50 text-sky-800 ring-sky-300",
  in_progress: "bg-amber-50 text-amber-900 ring-amber-300",
  completed: "bg-emerald-50 text-emerald-800 ring-emerald-300",
  cancelled: "bg-rose-50 text-rose-800 ring-rose-300",
  closed: "bg-zinc-200 text-zinc-800 ring-zinc-400",
  expired: "bg-zinc-200 text-zinc-800 ring-zinc-400",
};

export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  return (
    <span
      data-testid="job-status"
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        STATUS_STYLES[status],
        className,
      )}
    >
      {JOB_STATUS_LABELS[status]}
    </span>
  );
}
