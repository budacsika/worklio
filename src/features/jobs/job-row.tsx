import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { type JobListItem } from "@/application/views";
import { StatusBadge } from "@/features/shared/status-badge";
import { formatRange } from "@/lib/datetime";

export function JobRow({ job, timeZone }: { job: JobListItem; timeZone: string }) {
  return (
    <li>
      <Link
        href={`/admin/munkak/${job.id}`}
        data-testid="job-row"
        className="flex flex-col gap-2 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50 md:grid md:grid-cols-[minmax(0,1fr)_16rem_7rem_1rem] md:items-center md:gap-4"
      >
        <span className="min-w-0">
          <span className="block truncate font-medium">{job.title}</span>
          <span className="block truncate text-sm text-muted-foreground">{job.address}</span>
        </span>
        <span className="text-sm">{formatRange(job.plannedStart, job.plannedEnd, timeZone)}</span>
        <span className="flex items-center gap-3 md:flex-col md:items-start md:gap-1">
          <StatusBadge status={job.status} />
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="size-3.5" aria-hidden />
            {job.participantCount} fő
          </span>
        </span>
        <ChevronRight className="hidden size-4 text-muted-foreground md:block" aria-hidden />
      </Link>
    </li>
  );
}
