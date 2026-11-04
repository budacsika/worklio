"use client";

import { type ExternalSheetView } from "@/application/views";
import { ErrorState, LoadingState } from "@/components/feedback";
import { AccessDeniedError } from "@/domain/errors";
import { AttachmentList } from "@/features/job-sheet/attachments";
import { CommentComposer } from "@/features/job-sheet/comment-composer";
import { Feed } from "@/features/job-sheet/feed";
import { eventText } from "@/features/job-sheet/event-text";
import { InstructionComposer } from "@/features/job-sheet/instruction-composer";
import { InstructionList } from "@/features/job-sheet/instruction-list";
import { JobFacts, ParticipantChips, ProgressList, Section } from "@/features/job-sheet/job-sections";
import { errorMessage } from "@/features/shared/run-action";
import { StatusBadge } from "@/features/shared/status-badge";
import { useApiQuery } from "@/features/shared/use-api-query";
import { getApi } from "@/lib/api";
import { AccessDeniedScreen } from "./access-denied-screen";
import { LiveHero } from "./live-hero";
import { QuickStatusBar } from "./quick-status-bar";
import { TransparencyNotice } from "./transparency-notice";

/** Nyitott oldalon is ilyen gyakran ellenőrzi újra a hozzáférést és a rögzült jelzéseket. */
const ACCESS_RECHECK_MS = 3_000;

function Sheet({ token, view }: { token: string; view: ExternalSheetView }) {
  const { job, company, me } = view;
  const api = getApi().external;

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-background">
      <LiveHero view={view} />

      <main className="mx-auto -mt-6 w-full max-w-xl flex-1 space-y-3 rounded-t-3xl bg-background p-3 pt-4">
        <div className="space-y-2 px-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.8rem] text-muted-foreground">{company.name}</p>
            <StatusBadge status={job.status} />
          </div>
          <h1 className="text-lg leading-snug font-semibold wrap-anywhere">{job.title}</h1>
          <div className="text-muted-foreground">
            <JobFacts view={view} />
          </div>
        </div>
        {view.progress.some((item) => item.stage !== "idle") && (
          <div className="rounded-2xl border bg-card p-3.5">
            <ProgressList progress={view.progress} timeZone={company.timezone} />
          </div>
        )}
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
        <div className="mx-auto max-w-xl rounded-2xl border bg-card p-2.5 shadow-[0_8px_24px_-12px_rgb(18_48_92/0.35)]">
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
