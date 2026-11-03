"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { hu } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { type JobListItem } from "@/application/views";
import { EmptyState, ErrorState, LoadingState } from "@/components/feedback";
import { Button } from "@/components/ui/button";
import { useAdmin } from "@/features/auth/admin-context";
import { errorMessage } from "@/features/shared/run-action";
import { STATUS_STYLES, StatusBadge } from "@/features/shared/status-badge";
import { useApiQuery } from "@/features/shared/use-api-query";
import { formatDate, formatTime, toDayKey } from "@/lib/datetime";
import { cn } from "@/lib/utils";

type CalendarView = "month" | "week";

const WEEK_OPTIONS = { weekStartsOn: 1 } as const;
const MAX_JOBS_IN_CELL = 3;

function daysFor(cursor: Date, view: CalendarView): Date[] {
  const start = view === "month" ? startOfWeek(startOfMonth(cursor), WEEK_OPTIONS) : startOfWeek(cursor, WEEK_OPTIONS);
  const end = view === "month" ? endOfWeek(endOfMonth(cursor), WEEK_OPTIONS) : endOfWeek(cursor, WEEK_OPTIONS);
  return eachDayOfInterval({ start, end });
}

function titleFor(cursor: Date, view: CalendarView): string {
  if (view === "month") return format(cursor, "yyyy. LLLL", { locale: hu });
  const start = startOfWeek(cursor, WEEK_OPTIONS);
  return `${format(start, "yyyy. MMM d.", { locale: hu })} – ${format(addDays(start, 6), "MMM d.", { locale: hu })}`;
}

function CalendarJob({ job, timeZone, detailed }: { job: JobListItem; timeZone: string; detailed: boolean }) {
  return (
    <Link
      href={`/admin/munkak/${job.id}`}
      title={job.title}
      className={cn(
        "block overflow-hidden rounded-lg px-2 py-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring",
        STATUS_STYLES[job.status],
      )}
    >
      <span className="block font-bold">{formatTime(job.plannedStart, timeZone)}</span>
      <span className={detailed ? "block wrap-anywhere" : "block truncate"}>{job.title}</span>
      {detailed && <span className="mt-0.5 block opacity-80">{job.address}</span>}
    </Link>
  );
}

export function CalendarPage() {
  const { company } = useAdmin();
  const timeZone = company.timezone;
  const [view, setView] = useState<CalendarView>("month");
  const [cursor, setCursor] = useState(() => new Date());
  const jobs = useApiQuery("calendar", (api) => api.admin.listJobs({ scope: "all" }));

  const days = useMemo(() => daysFor(cursor, view), [cursor, view]);
  const todayKey = toDayKey(new Date().toISOString(), timeZone);

  const byDay = useMemo(() => {
    const map = new Map<string, JobListItem[]>();
    if (jobs.status !== "ready") return map;
    for (const job of jobs.data) {
      const key = toDayKey(job.plannedStart, timeZone);
      map.set(key, [...(map.get(key) ?? []), job]);
    }
    return map;
  }, [jobs, timeZone]);

  function move(direction: 1 | -1) {
    setCursor((current) => (view === "month" ? addMonths(current, direction) : addWeeks(current, direction)));
  }

  const agendaDays = days.filter((day) => byDay.has(format(day, "yyyy-MM-dd")) && (view === "week" || isSameMonth(day, cursor)));

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-5xl">Naptár</h1>
        <div className="ml-auto inline-flex rounded-xl bg-card p-1 ring-1 ring-foreground/8" role="group" aria-label="Nézet">
          {(["month", "week"] as const).map((option) => (
            <Button
              key={option}
              size="sm"
              variant={view === option ? "default" : "ghost"}
              aria-pressed={view === option}
              onClick={() => setView(option)}
            >
              {option === "month" ? "Hónap" : "Hét"}
            </Button>
          ))}
        </div>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <Button variant="outline" size="icon" className="size-10 md:size-8" aria-label="Előző" onClick={() => move(-1)}>
          <ChevronLeft aria-hidden />
        </Button>
        <Button variant="outline" className="h-10 md:h-8" onClick={() => setCursor(new Date())}>
          Ma
        </Button>
        <Button variant="outline" size="icon" className="size-10 md:size-8" aria-label="Következő" onClick={() => move(1)}>
          <ChevronRight aria-hidden />
        </Button>
        <h2 className="ml-2 font-display text-xl font-bold tracking-tight" data-testid="calendar-title" aria-live="polite">
          {titleFor(cursor, view)}
        </h2>
      </div>

      {jobs.status === "loading" && <LoadingState />}
      {jobs.status === "error" && <ErrorState message={errorMessage(jobs.error)} />}
      {jobs.status === "ready" && (
        <>
          <div className="hidden overflow-hidden rounded-3xl bg-border ring-1 ring-border md:block" data-testid="calendar-grid">
            <div className="grid grid-cols-7 gap-px text-center text-xs font-semibold">
              {days.slice(0, 7).map((day) => (
                <div key={day.toISOString()} className="bg-sidebar py-2.5 text-sidebar-foreground capitalize">
                  {format(day, "EEEE", { locale: hu })}
                </div>
              ))}
            </div>
            <div className="mt-px grid grid-cols-[repeat(7,minmax(0,1fr))] gap-px">
              {days.map((day) => {
                const key = format(day, "yyyy-MM-dd");
                const dayJobs = byDay.get(key) ?? [];
                const visible = view === "week" ? dayJobs : dayJobs.slice(0, MAX_JOBS_IN_CELL);
                const hidden = dayJobs.length - visible.length;
                const outside = view === "month" && !isSameMonth(day, cursor);
                return (
                  <div
                    key={key}
                    className={cn("min-w-0 space-y-1 bg-card p-1.5", view === "week" ? "min-h-72" : "min-h-28", outside && "bg-muted/60")}
                  >
                    <div
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full font-display text-sm font-bold",
                        key === todayKey && "bg-primary text-primary-foreground",
                        outside && "text-muted-foreground",
                      )}
                    >
                      {format(day, "d")}
                    </div>
                    {visible.map((job) => (
                      <CalendarJob key={job.id} job={job} timeZone={timeZone} detailed={view === "week"} />
                    ))}
                    {hidden > 0 && (
                      <button
                        type="button"
                        className="text-xs font-semibold underline underline-offset-2"
                        onClick={() => {
                          setCursor(day);
                          setView("week");
                        }}
                      >
                        +{hidden} további
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 md:hidden" data-testid="calendar-agenda">
            {agendaDays.length === 0 && <EmptyState icon={CalendarDays} title="Ebben az időszakban nincs munka" />}
            {agendaDays.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const dayJobs = byDay.get(key) ?? [];
              return (
                <section key={key}>
                  <h3 className="mb-2 font-display font-bold">{formatDate(dayJobs[0].plannedStart, timeZone)}</h3>
                  <ul className="space-y-2">
                    {dayJobs.map((job) => (
                      <li key={job.id}>
                        <Link href={`/admin/munkak/${job.id}`} className="block rounded-2xl bg-card p-3.5 ring-1 ring-foreground/6">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">{formatTime(job.plannedStart, timeZone)}</span>
                            <StatusBadge status={job.status} />
                          </span>
                          <span className="mt-1 block font-display text-lg font-bold">{job.title}</span>
                          <span className="block text-sm text-muted-foreground">{job.address}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
