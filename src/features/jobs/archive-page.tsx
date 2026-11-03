"use client";

import { Archive } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/feedback";
import { useAdmin } from "@/features/auth/admin-context";
import { errorMessage } from "@/features/shared/run-action";
import { useApiQuery } from "@/features/shared/use-api-query";
import { JobRow } from "./job-row";

export function ArchivePage() {
  const { company } = useAdmin();
  const jobs = useApiQuery("archive", (api) => api.admin.listJobs({ scope: "archive" }));

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-5xl">Archívum</h1>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        A lezárt és lejárt munkalapok csak itt, csak olvasásra érhetők el. Külső link nem nyitja meg őket.
      </p>
      {jobs.status === "loading" && <LoadingState />}
      {jobs.status === "error" && <ErrorState message={errorMessage(jobs.error)} />}
      {jobs.status === "ready" &&
        (jobs.data.length === 0 ? (
          <EmptyState icon={Archive} title="Az archívum üres" />
        ) : (
          <ul className="space-y-2">
            {[...jobs.data].reverse().map((job) => (
              <JobRow key={job.id} job={job} timeZone={company.timezone} />
            ))}
          </ul>
        ))}
    </>
  );
}
