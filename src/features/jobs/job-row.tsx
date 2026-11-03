import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { type JobListItem } from "@/application/views";
import { StatusBadge } from "@/features/shared/status-badge";
import { formatDayBlock, formatTime } from "@/lib/datetime";

export function JobRow({ job, timeZone }: { job: JobListItem; timeZone: string }) {
  const { day, month, weekday } = formatDayBlock(job.plannedStart, timeZone);

  return (
    <li>
      <Link
        href={`/admin/munkak/${job.id}`}
        data-testid="job-row"
        className="group flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/6 transition outline-none hover:ring-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50 md:gap-5 md:p-4"
      >
        <span className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-muted py-2 text-center md:w-20">
          <span className="text-[0.65rem] font-semibold uppercase opacity-60">{month}</span>
          <span className="font-display text-2xl leading-none font-extrabold md:text-3xl">{day}</span>
          <span className="text-[0.65rem] font-medium opacity-60">{weekday}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-lg font-bold tracking-tight">{job.title}</span>
          <span className="block truncate text-sm text-muted-foreground">{job.address}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 md:hidden">
            <StatusBadge status={job.status} />
            <span className="text-xs font-medium">
              {formatTime(job.plannedStart, timeZone)}–{formatTime(job.plannedEnd, timeZone)}
            </span>
          </span>
        </span>
        <span className="hidden w-28 shrink-0 text-sm font-semibold tabular-nums md:block">
          {formatTime(job.plannedStart, timeZone)}–{formatTime(job.plannedEnd, timeZone)}
        </span>
        <span className="hidden w-16 shrink-0 items-center gap-1 text-sm text-muted-foreground md:inline-flex">
          <Users className="size-4" aria-hidden />
          {job.participantCount} fő
        </span>
        <span className="hidden w-30 shrink-0 md:block">
          <StatusBadge status={job.status} />
        </span>
        <ArrowUpRight
          className="hidden size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground md:block"
          aria-hidden
        />
      </Link>
    </li>
  );
}
