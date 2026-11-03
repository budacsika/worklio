import { evaluateAccess } from "@/domain/access";
import { AccessDeniedError, AppError } from "@/domain/errors";
import { type Job } from "@/domain/job";
import { toPublicParticipant, type JobParticipant, type ParticipantRole } from "@/domain/participant";
import { allowedSignals, expectedArrivalAfterDelay, workerProgress } from "@/domain/worker-progress";
import {
  appendInstruction,
  buildSharedView,
  recordEvent,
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
  sendWorkerSignal(rawToken: string, input: WorkerSignalInput): Promise<void>;
  getAttachmentFile(rawToken: string, attachmentId: string): Promise<FileDownload>;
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

  return {
    async openSheet(rawToken) {
      const { job, participant } = await authorize(rawToken);
      const shared = await buildSharedView(deps, job);
      return { ...shared, me: toPublicParticipant(participant) };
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
      const { job, participant, actor } = await authorize(rawToken);
      if (participant.role !== "customer") {
        throw new AppError("forbidden", "Helyszíni tudnivalót az ügyfél vagy az adminisztrátor vehet fel.");
      }
      const input = parseOrThrow(instructionInputSchema, rawInput);
      await appendInstruction(deps, job, actor, input);
    },

    async sendWorkerSignal(rawToken, rawInput) {
      const { job, participant, actor } = await authorize(rawToken);
      if (participant.role !== "worker") {
        throw new AppError("forbidden", "Gyors jelzést csak a munkát végző küldhet.");
      }
      const input = parseOrThrow(workerSignalInputSchema, rawInput);

      const events = await deps.events.listByJob(job.companyId, job.id);
      const [own] = workerProgress([toPublicParticipant(participant)], events);
      if (!allowedSignals(own.stage).includes(input.signal)) {
        throw new AppError("conflict", "Ez a jelzés most nem küldhető.");
      }

      // A jelzés csak esemény: a munkalap státuszát és az eredeti időpontot nem írja át.
      if (input.signal === "delayed") {
        const delayMinutes = input.delayMinutes ?? 0;
        await recordEvent(deps, job, actor, {
          type: "delayed",
          delayMinutes,
          expectedArrivalAt: expectedArrivalAfterDelay(job, delayMinutes, deps.clock.now()),
        });
        await simulateNotifications(deps, job, "delay", actor);
        return;
      }
      await recordEvent(deps, job, actor, { type: input.signal });
      await simulateNotifications(deps, job, "progress", actor);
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
