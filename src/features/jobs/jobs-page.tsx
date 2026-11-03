"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, format } from "date-fns";
import { ClipboardList, Plus, Search, TriangleAlert } from "lucide-react";
import { type JobListItem } from "@/application/views";
import { EmptyState, ErrorState, LoadingState } from "@/components/feedback";
import { Field } from "@/components/form-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JOB_STATUS_LABELS, type JobStatus } from "@/domain/job";
import { useAdmin } from "@/features/auth/admin-context";
import { errorMessage } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { fromLocalInput, toDayKey } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { JobRow } from "./job-row";

const ACTIVE_STATUSES: JobStatus[] = ["draft", "scheduled", "in_progress", "completed", "cancelled"];

/** A gyorsgombok: az alapérték a mától számított 30 nap, a munkák nagy része ide esik. */
const PERIODS = [
  { label: "Ma", days: 0 },
  { label: "7 nap", days: 7 },
  { label: "30 nap", days: 30 },
] as const;

const DEFAULT_PERIOD_DAYS = 30;

function periodEnd(today: string, days: number): string {
  return format(addDays(new Date(`${today}T12:00:00`), days), "yyyy-MM-dd");
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "bg-sidebar text-sidebar-foreground" : "bg-card ring-1 ring-foreground/8 hover:ring-foreground/30",
      )}
    >
      {children}
    </button>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl p-4 md:p-5",
        highlight ? "bg-primary text-primary-foreground" : "bg-sidebar text-sidebar-foreground",
      )}
    >
      <p className="font-display text-4xl leading-none font-extrabold tabular-nums md:text-5xl">{value}</p>
      <p className="mt-2 text-xs font-medium opacity-80 md:text-sm">{label}</p>
    </div>
  );
}

function JobStats({ jobs, timeZone }: { jobs: JobListItem[]; timeZone: string }) {
  const today = toDayKey(new Date().toISOString(), timeZone);
  const count = (status: JobStatus) => jobs.filter((job) => job.status === status).length;
  return (
    <div className="mb-5 grid grid-cols-2 gap-2.5 md:grid-cols-4" data-testid="job-stats">
      <Stat label="Mai munka" value={jobs.filter((job) => toDayKey(job.plannedStart, timeZone) === today).length} highlight />
      <Stat label="Folyamatban" value={count("in_progress")} />
      <Stat label="Ütemezett" value={count("scheduled")} />
      <Stat label="Vázlat" value={count("draft")} />
    </div>
  );
}

export function JobsPage() {
  const { company } = useAdmin();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<JobStatus | "">("");
  const timeZone = company.timezone;
  const [today] = useState(() => toDayKey(new Date().toISOString(), timeZone));
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(() => periodEnd(today, DEFAULT_PERIOD_DAYS));

  const all = useApiQuery("jobs-all", (api) => api.admin.listJobs({ scope: "active" }));
  const jobs = useApiQuery(`jobs:${search}:${status}:${from}:${to}`, (api) =>
    api.admin.listJobs({
      scope: "active",
      search,
      status: status || undefined,
      from: from ? (fromLocalInput(from, timeZone) ?? undefined) : undefined,
      to: to ? (fromLocalInput(`${to}T23:59`, timeZone) ?? undefined) : undefined,
    }),
  );
  // A korábbi, le nem zárt munkák az időszaktól függetlenül látszanak, hogy ne maradjanak el.
  const attention = useApiQuery(`jobs-attention:${search}:${status}:${today}`, (api) =>
    api.admin.listJobs({
      scope: "active",
      search,
      status: status || undefined,
      to: fromLocalInput(today, timeZone) ?? undefined,
    }),
  );
  const showAttention = from !== "" && from >= today;
  const attentionJobs = showAttention && attention.status === "ready" ? attention.data : [];

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-5xl">Munkalapok</h1>
        <Button asChild className="h-11 px-4">
          <Link href="/admin/munkak/uj">
            <Plus aria-hidden /> Új munkalap
          </Link>
        </Button>
      </div>

      {all.status === "ready" && <JobStats jobs={all.data} timeZone={timeZone} />}

      <div className="mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-[minmax(0,1fr)_10rem_10rem]">
          <div className="col-span-2 lg:col-span-1">
            <Field id="job-search" label="Keresés">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="job-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cím vagy helyszín"
                  className="h-11 rounded-xl bg-card pl-9"
                />
              </div>
            </Field>
          </div>
          <Field id="job-from" label="Ettől">
            <Input id="job-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-11 rounded-xl bg-card" />
          </Field>
          <Field id="job-to" label="Eddig">
            <Input id="job-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-11 rounded-xl bg-card" />
          </Field>
        </div>

        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="group" aria-label="Időszak">
          {PERIODS.map(({ label, days }) => {
            const end = periodEnd(today, days);
            return (
              <Chip
                key={label}
                active={from === today && to === end}
                onClick={() => {
                  setFrom(today);
                  setTo(end);
                }}
              >
                {label}
              </Chip>
            );
          })}
          <Chip
            active={from === "" && to === ""}
            onClick={() => {
              setFrom("");
              setTo("");
            }}
          >
            Teljes időszak
          </Chip>
        </div>

        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="group" aria-label="Állapot szerinti szűrés">
          {(["", ...ACTIVE_STATUSES] as const).map((value) => (
            <Chip key={value} active={status === value} onClick={() => setStatus(value)}>
              {value === "" ? "Mind" : JOB_STATUS_LABELS[value]}
            </Chip>
          ))}
        </div>
      </div>

      {attentionJobs.length > 0 && (
        <section className="mb-5" data-testid="attention-jobs">
          <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold tracking-tight">
            <TriangleAlert className="size-5" aria-hidden />
            Figyelmet igényel ({attentionJobs.length})
          </h2>
          <p className="mb-2 text-sm text-muted-foreground">Korábbi munkák, amelyek még nincsenek lezárva.</p>
          <ul className="space-y-2">
            {attentionJobs.map((job) => (
              <JobRow key={job.id} job={job} timeZone={timeZone} />
            ))}
          </ul>
        </section>
      )}

      {jobs.status === "loading" && <LoadingState />}
      {jobs.status === "error" && <ErrorState message={errorMessage(jobs.error)} />}
      {jobs.status === "ready" &&
        (jobs.data.length === 0 ? (
          attentionJobs.length === 0 && (
            <EmptyState icon={ClipboardList} title="Nincs találat">
              Ebben az időszakban nincs ilyen munka. Módosíts a szűrőkön, vagy hozz létre új munkalapot.
            </EmptyState>
          )
        ) : (
          <ul className="space-y-2">
            {jobs.data.map((job) => (
              <JobRow key={job.id} job={job} timeZone={timeZone} />
            ))}
          </ul>
        ))}
    </>
  );
}
