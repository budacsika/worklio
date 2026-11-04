"use client";

import Link from "next/link";
import { ArrowLeft, Archive, Lock, Pencil, TimerOff } from "lucide-react";
import { type AdminJobDetail } from "@/application/views";
import { ConfirmButton } from "@/components/confirm-button";
import { ErrorState, LoadingState } from "@/components/feedback";
import { DemoBadge } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { allowedManualTransitions, type JobStatus } from "@/domain/job";
import { allWorkersFinished } from "@/domain/worker-progress";
import { AttachmentList } from "@/features/job-sheet/attachments";
import { CommentComposer } from "@/features/job-sheet/comment-composer";
import { Feed } from "@/features/job-sheet/feed";
import { InstructionComposer } from "@/features/job-sheet/instruction-composer";
import { InstructionList } from "@/features/job-sheet/instruction-list";
import { JobFacts, ProgressList, Section } from "@/features/job-sheet/job-sections";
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
          variant={to === "cancelled" ? "outline" : "default"}
          className="h-11 md:h-10"
          onClick={() => void runAction(() => api.changeStatus(job.id, to), "Állapot frissítve.")}
        >
          {TRANSITION_LABELS[to]}
        </Button>
      ))}
      <Button asChild variant="outline" className="h-11 md:h-10">
        <Link href={`/admin/munkak/${job.id}/szerkesztes`}>
          <Pencil aria-hidden /> Szerkesztés
        </Link>
      </Button>
      <ConfirmButton
        variant="destructive"
        className="h-11 md:h-10"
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
        className="h-11 text-muted-foreground md:h-10"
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

      <header className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-2xl bg-sidebar p-5 text-sidebar-foreground md:px-6">
        <div className="min-w-0 flex-1 basis-80 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere">{job.title}</h1>
            <StatusBadge status={job.status} onDark />
          </div>
          <JobFacts view={detail} />
          {job.expiresAt && !detail.readOnly && (
            <p className="text-xs opacity-75">Automatikus lejárat: {formatDateTime(job.expiresAt, timeZone)}</p>
          )}
        </div>
        {detail.progress.some((item) => item.stage !== "idle") && (
          <div className="w-full sm:w-72">
            <ProgressList progress={detail.progress} timeZone={timeZone} onDark />
          </div>
        )}
      </header>

      <div className="mb-4 space-y-3">
        {detail.readOnly ? (
          <p
            data-testid="archive-banner"
            className="flex items-center gap-2 rounded-2xl bg-muted p-3 text-sm font-medium"
          >
            <Archive className="size-4 shrink-0" aria-hidden />
            Archív munkalap: csak olvasható, külső link nem nyitja meg.
          </p>
        ) : (
          <StatusActions detail={detail} />
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          {allWorkersFinished(detail.progress) && (job.status === "scheduled" || job.status === "in_progress") && (
            <p data-testid="all-finished" className="rounded-2xl border border-success bg-card p-3.5 text-sm font-medium">
              Minden szakember jelezte, hogy végzett. Ha rendben van, jelöld a munkát elvégzettnek.
            </p>
          )}
          <Section title="Kiemelt helyszíni tudnivalók">
            <InstructionList
              instructions={detail.instructions}
              timeZone={timeZone}
              canEdit={() => !detail.readOnly}
              onUpdate={(id, input) => api.updateInstruction(job.id, id, input)}
            />
            {!detail.readOnly && <InstructionComposer onAdd={(input) => api.addInstruction(job.id, input)} />}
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
            <Feed items={detail.feed} timeZone={timeZone} viewer={{ kind: "admin" }} />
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
  const detail = useApiQuery(`job:${jobId}`, (api) => api.admin.getJob(jobId), { refreshMs: 3_000 });

  if (detail.status === "loading") return <LoadingState rows={4} />;
  if (detail.status === "error") return <ErrorState message={errorMessage(detail.error)} />;
  return <JobDetail detail={detail.data} />;
}
