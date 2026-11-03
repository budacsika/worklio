"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardList, Plus, Search } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/feedback";
import { Field, NativeSelect } from "@/components/form-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JOB_STATUS_LABELS, type JobStatus } from "@/domain/job";
import { useAdmin } from "@/features/auth/admin-context";
import { errorMessage } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { fromLocalInput } from "@/lib/datetime";
import { JobRow } from "./job-row";

const ACTIVE_STATUSES: JobStatus[] = ["draft", "scheduled", "in_progress", "completed", "cancelled"];

export function JobsPage() {
  const { company } = useAdmin();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<JobStatus | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const timeZone = company.timezone;
  const jobs = useApiQuery(`jobs:${search}:${status}:${from}:${to}`, (api) =>
    api.admin.listJobs({
      scope: "active",
      search,
      status: status || undefined,
      from: from ? (fromLocalInput(from, timeZone) ?? undefined) : undefined,
      to: to ? (fromLocalInput(`${to}T23:59`, timeZone) ?? undefined) : undefined,
    }),
  );
  const filtered = search !== "" || status !== "" || from !== "" || to !== "";

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Munkalapok</h1>
        <Button asChild className="h-10">
          <Link href="/admin/munkak/uj">
            <Plus aria-hidden /> Új munkalap
          </Link>
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 rounded-xl border bg-card p-4 lg:grid-cols-[minmax(0,1fr)_11rem_10rem_10rem] [&>*:nth-child(-n+2)]:col-span-2 lg:[&>*:nth-child(-n+2)]:col-span-1">
        <Field id="job-search" label="Keresés">
          <div className="relative">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="job-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cím vagy helyszín"
              className="h-10 pl-8 md:h-9"
            />
          </div>
        </Field>
        <Field id="job-status" label="Állapot">
          <NativeSelect id="job-status" value={status} onChange={(event) => setStatus(event.target.value as JobStatus | "")}>
            <option value="">Mind</option>
            {ACTIVE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {JOB_STATUS_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="job-from" label="Ettől">
          <Input id="job-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-10 md:h-9" />
        </Field>
        <Field id="job-to" label="Eddig">
          <Input id="job-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-10 md:h-9" />
        </Field>
      </div>

      {jobs.status === "loading" && <LoadingState />}
      {jobs.status === "error" && <ErrorState message={errorMessage(jobs.error)} />}
      {jobs.status === "ready" &&
        (jobs.data.length === 0 ? (
          <EmptyState icon={ClipboardList} title={filtered ? "Nincs találat" : "Még nincs munkalap"}>
            {filtered ? "Módosíts a szűrőkön." : "Hozd létre az első munkalapot."}
          </EmptyState>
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
