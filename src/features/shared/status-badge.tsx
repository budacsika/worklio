import { JOB_STATUS_LABELS, type JobStatus } from "@/domain/job";
import { cn } from "@/lib/utils";

export const STATUS_STYLES: Record<JobStatus, string> = {
  draft: "bg-border text-foreground",
  scheduled: "bg-secondary text-secondary-foreground",
  in_progress: "bg-primary text-primary-foreground",
  completed: "bg-success text-white",
  cancelled: "bg-rose-100 text-rose-900",
  closed: "bg-sidebar text-sidebar-foreground",
  expired: "bg-sidebar text-sidebar-foreground",
};

export function StatusBadge({
  status,
  onDark,
  className,
}: {
  status: JobStatus;
  /** Sötét fejlécen fehér alapon jelenik meg, hogy minden állapot olvasható maradjon. */
  onDark?: boolean;
  className?: string;
}) {
  return (
    <span
      data-testid="job-status"
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        onDark ? "bg-white text-sidebar" : STATUS_STYLES[status],
        className,
      )}
    >
      {JOB_STATUS_LABELS[status]}
    </span>
  );
}
