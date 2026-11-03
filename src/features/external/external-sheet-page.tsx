"use client";

import { type ExternalSheetView } from "@/application/views";
import { ErrorState, LoadingState } from "@/components/feedback";
import { Brand, DemoBadge } from "@/components/layout/brand";
import { AccessDeniedError } from "@/domain/errors";
import { ACTOR_ROLE_LABELS } from "@/domain/participant";
import { AttachmentList } from "@/features/job-sheet/attachments";
import { CommentComposer } from "@/features/job-sheet/comment-composer";
import { Feed } from "@/features/job-sheet/feed";
import { DelayBanner, InstructionList, JobFacts, ParticipantChips, Section } from "@/features/job-sheet/job-sections";
import { errorMessage } from "@/features/shared/run-action";
import { StatusBadge } from "@/features/shared/status-badge";
import { useApiQuery } from "@/features/shared/use-api-query";
import { getApi } from "@/lib/api";
import { AccessDeniedScreen } from "./access-denied-screen";
import { QuickStatusBar } from "./quick-status-bar";
import { TransparencyNotice } from "./transparency-notice";

/** Nyitott oldalon is ilyen gyakran ellenőrzi újra a hozzáférést. */
const ACCESS_RECHECK_MS = 10_000;

function Sheet({ token, view }: { token: string; view: ExternalSheetView }) {
  const { job, company, me } = view;
  const api = getApi().external;

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-background">
      <header className="bg-primary px-4 pt-3 pb-4 text-primary-foreground">
        <div className="mx-auto max-w-xl">
          <div className="mb-3 flex items-center justify-between gap-2">
            <Brand className="text-base" />
            <DemoBadge />
          </div>
          <p className="text-xs opacity-85">{company.name}</p>
          <h1 className="mb-2 text-xl font-semibold wrap-anywhere">{job.title}</h1>
          <JobFacts view={view} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={job.status} />
            <span className="text-xs opacity-90" data-testid="viewer">
              {me.displayName} ({ACTOR_ROLE_LABELS[me.role]}) nézete
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 space-y-3 p-3">
        <TransparencyNotice participantId={me.id} />
        <DelayBanner view={view} />
        {me.role === "worker" && (
          <Section title="Gyors jelzés">
            <QuickStatusBar onSend={(input) => api.sendQuickStatus(token, input)} />
          </Section>
        )}
        <Section title="Kiemelt helyszíni tudnivalók">
          <InstructionList instructions={view.instructions} />
        </Section>
        {job.description && (
          <Section title="Leírás">
            <p className="text-sm wrap-anywhere whitespace-pre-wrap">{job.description}</p>
          </Section>
        )}
        <Section title="Résztvevők">
          <ParticipantChips participants={view.participants} />
        </Section>
        <Section title={`Csatolmányok (${view.attachments.length})`}>
          <AttachmentList
            attachments={view.attachments}
            timeZone={company.timezone}
            loadFile={(id) => api.getAttachmentFile(token, id)}
          />
        </Section>
        <Section title="Közös üzenetfolyam">
          <Feed items={view.feed} timeZone={company.timezone} />
        </Section>
      </main>

      <footer className="sticky bottom-0 border-t bg-card px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl">
          <CommentComposer
            onSend={(body) => api.addComment(token, body)}
            onAttach={(file) => api.addAttachment(token, file)}
          />
        </div>
      </footer>
    </div>
  );
}

export function ExternalSheetPage({ token }: { token: string }) {
  const sheet = useApiQuery(`sheet:${token}`, (api) => api.external.openSheet(token), {
    refreshMs: ACCESS_RECHECK_MS,
  });

  if (sheet.status === "loading") {
    return (
      <div className="mx-auto w-full max-w-xl p-4">
        <LoadingState rows={4} />
      </div>
    );
  }
  if (sheet.status === "error") {
    if (sheet.error instanceof AccessDeniedError) return <AccessDeniedScreen reason={sheet.error.reason} />;
    return (
      <div className="p-4">
        <ErrorState message={errorMessage(sheet.error)} />
      </div>
    );
  }
  return <Sheet token={token} view={sheet.data} />;
}
