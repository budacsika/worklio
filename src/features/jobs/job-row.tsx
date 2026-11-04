import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { type JobListItem } from "@/application/views";
import { progressSummary, stepOf } from "@/domain/worker-progress";
import { StatusBadge } from "@/features/shared/status-badge";
import { formatDayBlock, formatTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

/** A táblázat oszlopai, a fejléc és a sorok közösen használják. */
const ROW_GRID = "md:grid md:grid-cols-[6rem_minmax(0,1fr)_12rem_6.5rem_7rem] md:items-center md:gap-3";

function ProgressCell({ job }: { job: JobListItem }) {
  const reached = Math.max(0, ...job.progress.map((item) => stepOf(item.stage)));
  const text =
    progressSummary(job.progress) ?? (job.status === "draft" ? "Még nincs közzétéve" : "Nincs még jelzés");

  return (
    <span className="flex flex-col gap-1">
      <span className="text-[0.8rem] font-medium">{text}</span>
      <span aria-hidden className="flex gap-1">
        {[1, 2, 3].map((step) => (
          <span key={step} className={cn("h-1.5 w-6.5 rounded-full", step <= reached ? "bg-primary" : "bg-border")} />
        ))}
      </span>
    </span>
  );
}

export function JobTableHeader() {
  return (
    <div className={cn("hidden border-b px-4 py-2.5 text-xs font-semibold text-muted-foreground", ROW_GRID)}>
      <span>Dátum</span>
      <span>Munka</span>
      <span>Haladás</span>
      <span>Idő</span>
      <span>Státusz</span>
    </div>
  );
}

export function JobRow({ job, timeZone }: { job: JobListItem; timeZone: string }) {
  const { day, month, weekday } = formatDayBlock(job.plannedStart, timeZone);
  const time = `${formatTime(job.plannedStart, timeZone)}–${formatTime(job.plannedEnd, timeZone)}`;

  return (
    <li>
      <Link
        href={`/admin/munkak/${job.id}`}
        data-testid="job-row"
        className={cn(
          "flex flex-col gap-2 px-4 py-3 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50",
          ROW_GRID,
        )}
      >
        <span className="text-sm whitespace-nowrap">
          {month} {day}., {weekday}
          <span className="ml-2 font-medium md:hidden">{time}</span>
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{job.title}</span>
          <span className="block truncate text-[0.8rem] text-muted-foreground">{job.address}</span>
        </span>
        <ProgressCell job={job} />
        <span className="hidden text-sm md:block">{time}</span>
        <span>
          <StatusBadge status={job.status} />
        </span>
      </Link>
    </li>
  );
}

export function AttentionRow({ job, timeZone }: { job: JobListItem; timeZone: string }) {
  const { day, month } = formatDayBlock(job.plannedStart, timeZone);
  const reason = job.status === "completed" ? "elvégezve, de nincs lezárva" : "az időpont elmúlt, nincs lezárva";

  return (
    <li>
      <Link
        href={`/admin/munkak/${job.id}`}
        data-testid="job-row"
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-warning bg-card px-4 py-3 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <TriangleAlert className="size-5 text-warning" aria-hidden />
        <span className="min-w-0 flex-1 basis-52">
          <span className="block text-[0.8rem] font-semibold text-warning">Figyelmet igényel: {reason}</span>
          <span className="block truncate font-semibold">{job.title}</span>
        </span>
        <span className="text-sm text-muted-foreground">
          {month} {day}.
        </span>
        <StatusBadge status={job.status} />
      </Link>
    </li>
  );
}
