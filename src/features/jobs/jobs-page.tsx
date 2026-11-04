"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, format } from "date-fns";
import { ClipboardList, Plus, Search } from "lucide-react";
import { type JobListItem } from "@/application/views";
import { EmptyState, ErrorState, LoadingState } from "@/components/feedback";
import { Field, NativeSelect } from "@/components/form-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JOB_STATUS_LABELS, type JobStatus } from "@/domain/job";
import { useAdmin } from "@/features/auth/admin-context";
import { ProgressList } from "@/features/job-sheet/job-sections";
import { errorMessage } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { fromLocalInput, toDayKey } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { AttentionRow, JobRow, JobTableHeader } from "./job-row";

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
        "h-10 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "border-sidebar bg-sidebar text-sidebar-foreground" : "bg-card hover:border-primary",
      )}
    >
      {children}
    </button>
  );
}

function StatButton({
  label,
  value,
  dot,
  active,
  onClick,
}: {
  label: string;
  value: number;
  dot: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex flex-col gap-1.5 rounded-2xl border p-3.5 text-left transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "border-sidebar bg-sidebar text-sidebar-foreground" : "bg-card hover:border-primary",
      )}
    >
      <span className={cn("flex items-center gap-2 text-[0.8rem] font-semibold", !active && "text-muted-foreground")}>
        <span aria-hidden className={cn("size-2.5 rounded-full", active ? "bg-white" : dot)} />
        {label}
      </span>
      <span className="text-3xl leading-none font-bold tabular-nums">{value}</span>
    </button>
  );
}

function LiveJobBanner({ job, timeZone }: { job: JobListItem; timeZone: string }) {
  return (
    <Link
      href={`/admin/munkak/${job.id}`}
      data-testid="live-job"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl bg-sidebar px-5 py-4 text-sidebar-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="min-w-0 flex-1 basis-64">
        <span className="block text-[0.8rem] opacity-85">Most folyamatban</span>
        <span className="block text-xl font-semibold tracking-tight wrap-anywhere">{job.title}</span>
      </span>
      {job.progress.some((item) => item.stage !== "idle") && (
        <span className="block w-full sm:w-72">
          <ProgressList progress={job.progress} timeZone={timeZone} onDark />
        </span>
      )}
    </Link>
  );
}

export function JobsPage() {
  const { company } = useAdmin();
  const timeZone = company.timezone;
  const [today] = useState(() => toDayKey(new Date().toISOString(), timeZone));
  const defaultTo = periodEnd(today, DEFAULT_PERIOD_DAYS);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<JobStatus | "">("");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(defaultTo);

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

  const allJobs = all.status === "ready" ? all.data : [];
  const liveJob = allJobs.find((job) => job.status === "in_progress");
  const count = (value: JobStatus) => allJobs.filter((job) => job.status === value).length;
  const todayCount = allJobs.filter((job) => toDayKey(job.plannedStart, timeZone) === today).length;

  function setPeriod(nextFrom: string, nextTo: string) {
    setFrom(nextFrom);
    setTo(nextTo);
  }

  /** A gomb a darabszámának megfelelő listát mutatja, ezért az időszakot is kinyitja. */
  function toggleStatus(value: JobStatus) {
    if (status === value) {
      setStatus("");
      setPeriod(today, defaultTo);
    } else {
      setStatus(value);
      setPeriod("", "");
    }
  }

  const todayActive = status === "" && from === today && to === today;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Munkalapok</h1>
        <Button asChild className="h-11 px-4">
          <Link href="/admin/munkak/uj">
            <Plus aria-hidden /> Új munkalap
          </Link>
        </Button>
      </div>

      <div
        className="grid grid-cols-2 gap-2.5 md:grid-cols-4"
        role="group"
        aria-label="Szűrés státusz szerint"
        data-testid="job-stats"
      >
        <StatButton
          label="Mai munka"
          value={todayCount}
          dot="bg-sidebar"
          active={todayActive}
          onClick={() => {
            setStatus("");
            if (todayActive) setPeriod(today, defaultTo);
            else setPeriod(today, today);
          }}
        />
        <StatButton
          label="Folyamatban"
          value={count("in_progress")}
          dot="bg-primary"
          active={status === "in_progress"}
          onClick={() => toggleStatus("in_progress")}
        />
        <StatButton
          label="Ütemezett"
          value={count("scheduled")}
          dot="bg-[#7fa6e8]"
          active={status === "scheduled"}
          onClick={() => toggleStatus("scheduled")}
        />
        <StatButton
          label="Vázlat"
          value={count("draft")}
          dot="bg-[#8c97a8]"
          active={status === "draft"}
          onClick={() => toggleStatus("draft")}
        />
      </div>

      {liveJob && <LiveJobBanner job={liveJob} timeZone={timeZone} />}

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="min-w-0 flex-1 basis-64">
            <Field id="job-search" label="Keresés">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="job-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Keresés címre vagy helyszínre"
                  className="h-10 bg-card pl-9"
                />
              </div>
            </Field>
          </div>
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Időszak">
            {PERIODS.map(({ label, days }) => {
              const end = periodEnd(today, days);
              return (
                <Chip key={label} active={from === today && to === end} onClick={() => setPeriod(today, end)}>
                  {label}
                </Chip>
              );
            })}
            <Chip active={from === "" && to === ""} onClick={() => setPeriod("", "")}>
              Teljes időszak
            </Chip>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:max-w-xl">
          <Field id="job-from" label="Ettől">
            <Input id="job-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-10 bg-card" />
          </Field>
          <Field id="job-to" label="Eddig">
            <Input id="job-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-10 bg-card" />
          </Field>
          <div className="col-span-2 sm:col-span-1">
            <Field id="job-status" label="Státusz">
              <NativeSelect id="job-status" value={status} onChange={(event) => setStatus(event.target.value as JobStatus | "")}>
                <option value="">Minden státusz</option>
                {ACTIVE_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {JOB_STATUS_LABELS[value]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
        </div>
      </div>

      {attentionJobs.length > 0 && (
        <ul className="space-y-2" data-testid="attention-jobs" aria-label="Figyelmet igénylő munkák">
          {attentionJobs.map((job) => (
            <AttentionRow key={job.id} job={job} timeZone={timeZone} />
          ))}
        </ul>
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
          <div className="overflow-hidden rounded-2xl border bg-card">
            <JobTableHeader />
            <ul className="divide-y">
              {jobs.data.map((job) => (
                <JobRow key={job.id} job={job} timeZone={timeZone} />
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}
