import { evaluateAccess } from "@/domain/access";
import {
  isWorkerSignal,
  SIGNAL_UNDO_WINDOW_SECONDS,
  type JobEvent,
} from "@/domain/activity";
import { AccessDeniedError, AppError } from "@/domain/errors";
import { type Job } from "@/domain/job";
import { toPublicParticipant, type JobParticipant, type ParticipantRole } from "@/domain/participant";
import { allowedSignals, expectedArrivalAfterDelay, workerProgress } from "@/domain/worker-progress";
import {
  appendInstruction,
  buildSharedView,
  recordEvent,
  reviseInstruction,
  settlePendingSignals,
  simulateNotifications,
  storeAttachment,
  syncExpiry,
  type Actor,
} from "./job-support";
import { type Dependencies } from "./ports";
import {
  commentBodySchema,
  instructionInputSchema,
  parseOrThrow,
  validateFile,
  workerSignalInputSchema,
  type InstructionInput,
  type WorkerSignalInput,
} from "./schemas";
import { type ExternalSheetView, type FileDownload } from "./views";

export interface ExternalService {
  openSheet(rawToken: string): Promise<ExternalSheetView>;
  addComment(rawToken: string, body: string): Promise<void>;
  addAttachment(rawToken: string, file: File): Promise<void>;
  addInstruction(rawToken: string, input: InstructionInput): Promise<void>;
  updateInstruction(rawToken: string, instructionId: string, input: InstructionInput): Promise<void>;
  sendWorkerSignal(rawToken: string, input: WorkerSignalInput): Promise<void>;
  undoSignal(rawToken: string, eventId: string): Promise<void>;
  /** A visszavonási idő kivárása nélkül azonnal rögzíti a jelzést. */
  confirmSignal(rawToken: string, eventId: string): Promise<void>;
  getAttachmentFile(rawToken: string, attachmentId: string): Promise<FileDownload>;
}

function findPending(events: readonly JobEvent[], participantId: string): JobEvent | undefined {
  return events.find((event) => event.pendingUntil !== null && event.participantId === participantId);
}

interface AccessContext {
  job: Job;
  participant: JobParticipant;
  actor: Actor & { role: ParticipantRole };
}

/**
 * A külső hozzáférés egyetlen kapuja: a munkalapot, a résztvevőt és a szerzőt
 * kizárólag a tokenből állapítja meg, minden hívásnál újra.
 */
export function createExternalService(deps: Dependencies): ExternalService {
  async function authorize(rawToken: string): Promise<AccessContext> {
    const token = await deps.accessTokens.findByHash(await deps.tokens.hash(rawToken));
    if (!token) throw new AccessDeniedError("unavailable");

    const storedJob = await deps.jobs.getById(token.companyId, token.jobId);
    const participant = await deps.participants.getById(token.companyId, token.participantId);
    if (!storedJob || !participant) throw new AccessDeniedError("unavailable");

    await settlePendingSignals(deps, storedJob);
    const job = await syncExpiry(deps, storedJob);
    const decision = evaluateAccess(token, job, deps.clock.now());
    if (!decision.allowed) throw new AccessDeniedError(decision.reason);

    return {
      job,
      participant,
      actor: {
        role: participant.role,
        name: participant.displayName,
        participantId: participant.id,
      },
    };
  }

  /** Csak a saját, még várakozó jelzés vonható vissza; a rögzült tény nem. */
  async function requirePending(job: Job, participantId: string, eventId: string): Promise<JobEvent> {
    const events = await deps.events.listByJob(job.companyId, job.id);
    const event = findPending(events, participantId);
    if (!event || event.id !== eventId) {
      throw new AppError("conflict", "Ez a jelzés már rögzült, nem vonható vissza.");
    }
    return event;
  }

  return {
    async openSheet(rawToken) {
      const { job, participant } = await authorize(rawToken);
      const me = toPublicParticipant(participant);
      const [shared, events] = await Promise.all([
        buildSharedView(deps, job),
        deps.events.listByJob(job.companyId, job.id),
      ]);
      const pending = findPending(events, participant.id);
      const [own] = workerProgress([me], events);

      return {
        ...shared,
        me,
        ownStage: own.stage,
        ownProgress: own,
        pendingSignal:
          pending?.pendingUntil && isWorkerSignal(pending.data)
            ? {
                eventId: pending.id,
                data: pending.data,
                undoUntil: pending.pendingUntil,
              }
            : null,
      };
    },

    async addComment(rawToken, rawBody) {
      const { job, participant, actor } = await authorize(rawToken);
      const body = parseOrThrow(commentBodySchema, rawBody);
      await deps.comments.insert({
        id: deps.ids.next(),
        companyId: job.companyId,
        jobId: job.id,
        authorRole: participant.role,
        authorName: participant.displayName,
        authorParticipantId: participant.id,
        body,
        createdAt: deps.clock.now().toISOString(),
      });
      await simulateNotifications(deps, job, "comment", actor);
    },

    async addAttachment(rawToken, file) {
      const { job, actor } = await authorize(rawToken);
      validateFile(file);
      await storeAttachment(deps, job, actor, file);
    },

    async addInstruction(rawToken, rawInput) {
      const { job, actor } = await authorize(rawToken);
      const input = parseOrThrow(instructionInputSchema, rawInput);
      await appendInstruction(deps, job, actor, input);
    },

    async updateInstruction(rawToken, instructionId, rawInput) {
      const { job, participant, actor } = await authorize(rawToken);
      const input = parseOrThrow(instructionInputSchema, rawInput);
      const existing = await deps.instructions.listByJob(job.companyId, job.id);
      const instruction = existing.find((item) => item.id === instructionId);
      if (!instruction) throw new AppError("not_found", "A tudnivaló nem található.");
      if (instruction.addedByParticipantId !== participant.id) {
        throw new AppError("forbidden", "Csak a saját tudnivalódat szerkesztheted.");
      }
      await reviseInstruction(deps, job, actor, instructionId, input);
    },

    async sendWorkerSignal(rawToken, rawInput) {
      const { job, participant, actor } = await authorize(rawToken);
      if (participant.role !== "worker") {
        throw new AppError("forbidden", "Gyors jelzést csak a munkát végző küldhet.");
      }
      const input = parseOrThrow(workerSignalInputSchema, rawInput);

      const events = await deps.events.listByJob(job.companyId, job.id);
      if (findPending(events, participant.id)) {
        throw new AppError("conflict", "Előbb küldd el vagy vond vissza az előző jelzést.");
      }
      const [own] = workerProgress([toPublicParticipant(participant)], events);
      if (!allowedSignals(own.stage).includes(input.signal)) {
        throw new AppError("conflict", "Ez a jelzés most nem küldhető.");
      }

      // A jelzés csak esemény: a munkalap státuszát és az eredeti időpontot nem írja át.
      const now = deps.clock.now();
      const pendingUntil = new Date(now.getTime() + SIGNAL_UNDO_WINDOW_SECONDS * 1000).toISOString();
      const delayMinutes = input.delayMinutes ?? 0;
      await recordEvent(
        deps,
        job,
        actor,
        input.signal === "delayed"
          ? {
              type: "delayed",
              delayMinutes,
              expectedArrivalAt: expectedArrivalAfterDelay(job, delayMinutes, now),
            }
          : { type: input.signal },
        pendingUntil,
      );
    },

    async undoSignal(rawToken, eventId) {
      const { job, participant } = await authorize(rawToken);
      const event = await requirePending(job, participant.id, eventId);
      await deps.events.remove(job.companyId, event.id);
    },

    async confirmSignal(rawToken, eventId) {
      const { job, participant } = await authorize(rawToken);
      const event = await requirePending(job, participant.id, eventId);
      await deps.events.update({ ...event, pendingUntil: deps.clock.now().toISOString() });
      await settlePendingSignals(deps, job);
    },

    async getAttachmentFile(rawToken, attachmentId) {
      const { job } = await authorize(rawToken);
      const attachment = await deps.attachments.getById(job.companyId, attachmentId);
      if (!attachment || attachment.jobId !== job.id) {
        throw new AppError("not_found", "A fájl nem található.");
      }
      const blob = await deps.files.get(attachment.storagePath);
      if (!blob) throw new AppError("not_found", "A fájl nem található.");
      return { blob, fileName: attachment.fileName, mimeType: attachment.mimeType };
    },
  };
}
