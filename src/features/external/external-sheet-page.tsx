"use client";

import { type ExternalSheetView } from "@/application/views";
import { ErrorState, LoadingState } from "@/components/feedback";
import { Brand, DemoBadge } from "@/components/layout/brand";
import { AccessDeniedError } from "@/domain/errors";
import { ACTOR_ROLE_LABELS } from "@/domain/participant";
import { AttachmentList } from "@/features/job-sheet/attachments";
import { CommentComposer } from "@/features/job-sheet/comment-composer";
import { Feed } from "@/features/job-sheet/feed";
import { eventText } from "@/features/job-sheet/event-text";
import { InstructionComposer } from "@/features/job-sheet/instruction-composer";
import { InstructionList } from "@/features/job-sheet/instruction-list";
import { JobFacts, ParticipantChips, ProgressBanner, Section } from "@/features/job-sheet/job-sections";
import { errorMessage } from "@/features/shared/run-action";
import { StatusBadge } from "@/features/shared/status-badge";
import { useApiQuery } from "@/features/shared/use-api-query";
import { getApi } from "@/lib/api";
import { AccessDeniedScreen } from "./access-denied-screen";
import { QuickStatusBar } from "./quick-status-bar";
import { TransparencyNotice } from "./transparency-notice";

/** Nyitott oldalon is ilyen gyakran ellenőrzi újra a hozzáférést és a rögzült jelzéseket. */
const ACCESS_RECHECK_MS = 3_000;

function Sheet({ token, view }: { token: string; view: ExternalSheetView }) {
  const { job, company, me } = view;
  const api = getApi().external;

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-background">
      <header className="rounded-b-[2rem] bg-sidebar px-4 pt-4 pb-6 text-sidebar-foreground">
        <div className="mx-auto max-w-xl">
          <div className="mb-6 flex items-center justify-between gap-2">
            <Brand className="text-lg" />
            <DemoBadge />
          </div>
          <p className="mb-1 text-sm font-medium text-primary">{company.name}</p>
          <h1 className="mb-4 font-display text-3xl leading-[1.05] font-extrabold tracking-tight wrap-anywhere">
            {job.title}
          </h1>
          <JobFacts view={view} />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <StatusBadge status={job.status} />
            <span className="text-xs opacity-80" data-testid="viewer">
              {me.displayName} ({ACTOR_ROLE_LABELS[me.role]}) nézete
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 space-y-3 p-3">
        <ProgressBanner view={view} />
        <TransparencyNotice participantId={me.id} />
        {me.role === "worker" && (
          <Section title="Gyors jelzés">
            <QuickStatusBar
              stage={view.ownStage}
              pending={
                view.pendingSignal && {
                  eventId: view.pendingSignal.eventId,
                  undoUntil: view.pendingSignal.undoUntil,
                  text: eventText(view.pendingSignal.data, me.displayName, company.timezone),
                }
              }
              onSend={(input) => api.sendWorkerSignal(token, input)}
              onUndo={(eventId) => api.undoSignal(token, eventId)}
              onConfirm={(eventId) => api.confirmSignal(token, eventId)}
              onElapsed={() => api.openSheet(token)}
            />
          </Section>
        )}
        <Section title="Kiemelt helyszíni tudnivalók">
          <InstructionList
            instructions={view.instructions}
            timeZone={company.timezone}
            canEdit={(item) => item.addedByParticipantId === me.id}
            onUpdate={(id, input) => api.updateInstruction(token, id, input)}
          />
          <InstructionComposer onAdd={(input) => api.addInstruction(token, input)} />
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
          <Feed
            items={view.feed}
            timeZone={company.timezone}
            viewer={{ kind: "participant", participantId: me.id }}
          />
        </Section>
      </main>

      <footer className="sticky bottom-0 z-20 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl rounded-2xl bg-card p-2.5 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)] ring-1 ring-foreground/8">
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
