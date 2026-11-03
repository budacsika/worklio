"use client";

import Link from "next/link";
import { ArrowLeft, Archive, Lock, Pencil, TimerOff } from "lucide-react";
import { type AdminJobDetail } from "@/application/views";
import { ConfirmButton } from "@/components/confirm-button";
import { ErrorState, LoadingState } from "@/components/feedback";
import { DemoBadge } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { allowedManualTransitions, type JobStatus } from "@/domain/job";
import { AttachmentList } from "@/features/job-sheet/attachments";
import { CommentComposer } from "@/features/job-sheet/comment-composer";
import { Feed } from "@/features/job-sheet/feed";
import { DelayBanner, InstructionList, JobFacts, Section } from "@/features/job-sheet/job-sections";
import { NotificationList } from "@/features/notifications/notification-list";
import { errorMessage, runAction } from "@/features/shared/run-action";
import { StatusBadge } from "@/features/shared/status-badge";
import { useApiQuery } from "@/features/shared/use-api-query";
import { getApi } from "@/lib/api";
import { formatDateTime } from "@/lib/datetime";
import { ParticipantsPanel } from "./participants-panel";

const TRANSITION_LABELS: Partial<Record<JobStatus, string>> = {
  scheduled: "Közzététel",
  in_progress: "Folyamatban",
  completed: "Elvégezve",
  cancelled: "Lemondás",
};

function StatusActions({ detail }: { detail: AdminJobDetail }) {
  const { job } = detail;
  const api = getApi().admin;

  return (
    <div className="flex flex-wrap gap-2">
      {allowedManualTransitions(job.status).map((to) => (
        <Button
          key={to}
          variant="outline"
          className="h-10 md:h-8"
          onClick={() => void runAction(() => api.changeStatus(job.id, to), "Állapot frissítve.")}
        >
          {TRANSITION_LABELS[to]}
        </Button>
      ))}
      <Button asChild variant="outline" className="h-10 md:h-8">
        <Link href={`/admin/munkak/${job.id}/szerkesztes`}>
          <Pencil aria-hidden /> Szerkesztés
        </Link>
      </Button>
      <ConfirmButton
        variant="destructive"
        className="h-10 md:h-8"
        dialogTitle="Lezárod a munkalapot?"
        description="Minden külső link azonnal megszűnik, a munkalap az archívumba kerül. Ez nem vonható vissza."
        confirmLabel="Lezárás"
        destructive
        onConfirm={async () => {
          await runAction(() => api.closeJob(job.id), "Munkalap lezárva, a külső linkek megszűntek.");
        }}
      >
        <Lock aria-hidden /> Lezárás
      </ConfirmButton>
      <ConfirmButton
        variant="ghost"
        className="h-10 md:h-8"
        dialogTitle="Szimulálod a lejáratot?"
        description="Bemutatóhoz: a munkalap lejárati ideje mostanra áll, így a külső linkek megszűnnek."
        confirmLabel="Lejárat szimulálása"
        onConfirm={async () => {
          await runAction(() => api.simulateExpiry(job.id), "A munkalap lejárt.");
        }}
      >
        <TimerOff aria-hidden /> Lejárat szimulálása <DemoBadge />
      </ConfirmButton>
    </div>
  );
}

function JobDetail({ detail }: { detail: AdminJobDetail }) {
  const { job, company } = detail;
  const timeZone = company.timezone;
  const api = getApi().admin;

  return (
    <>
      <Link
        href={detail.readOnly ? "/admin/archivum" : "/admin"}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {detail.readOnly ? "Archívum" : "Munkalapok"}
      </Link>

      <header className="mb-5 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{job.title}</h1>
          <StatusBadge status={job.status} />
        </div>
        <JobFacts view={detail} />
        {job.expiresAt && !detail.readOnly && (
          <p className="text-xs text-muted-foreground">Automatikus lejárat: {formatDateTime(job.expiresAt, timeZone)}</p>
        )}
        {detail.readOnly ? (
          <p
            data-testid="archive-banner"
            className="flex items-center gap-2 rounded-xl border bg-muted p-3 text-sm"
          >
            <Archive className="size-4 shrink-0" aria-hidden />
            Archív munkalap: csak olvasható, külső link nem nyitja meg.
          </p>
        ) : (
          <StatusActions detail={detail} />
        )}
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <DelayBanner view={detail} />
          <Section title="Kiemelt helyszíni tudnivalók">
            <InstructionList instructions={detail.instructions} />
          </Section>
          {job.description && (
            <Section title="Leírás">
              <p className="text-sm wrap-anywhere whitespace-pre-wrap">{job.description}</p>
            </Section>
          )}
          <Section title={`Csatolmányok (${detail.attachments.length})`}>
            <AttachmentList
              attachments={detail.attachments}
              timeZone={timeZone}
              loadFile={(id) => api.getAttachmentFile(id)}
            />
          </Section>
          <Section title="Közös üzenetfolyam">
            <Feed items={detail.feed} timeZone={timeZone} />
            {!detail.readOnly && (
              <div className="mt-4 border-t pt-4">
                <CommentComposer
                  onSend={(body) => api.addComment(job.id, body)}
                  onAttach={(file) => api.addAttachment(job.id, file)}
                />
              </div>
            )}
          </Section>
        </div>

        <aside className="min-w-0 space-y-4">
          <Section title="Résztvevők és linkek">
            <ParticipantsPanel detail={detail} />
          </Section>
          <Section title="Szimulált értesítések" action={<DemoBadge />}>
            {detail.notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">Még nincs értesítés ehhez a munkához.</p>
            ) : (
              <NotificationList items={[...detail.notifications].reverse().slice(0, 6)} timeZone={timeZone} />
            )}
          </Section>
        </aside>
      </div>
    </>
  );
}

export function JobDetailPage({ jobId }: { jobId: string }) {
  const detail = useApiQuery(`job:${jobId}`, (api) => api.admin.getJob(jobId));

  if (detail.status === "loading") return <LoadingState rows={4} />;
  if (detail.status === "error") return <ErrorState message={errorMessage(detail.error)} />;
  return <JobDetail detail={detail.data} />;
}
