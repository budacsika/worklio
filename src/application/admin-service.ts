import { linkStateOf } from "@/domain/access";
import { isSharedEvent } from "@/domain/activity";
import { type AdminSession } from "@/domain/company";
import { AppError } from "@/domain/errors";
import {
  canTransition,
  effectiveStatus,
  isArchived,
  isTerminal,
  JOB_STATUS_LABELS,
  type Job,
  type JobInstruction,
  type JobStatus,
} from "@/domain/job";
import { notificationPreview, type Notification } from "@/domain/notification";
import { toPublicParticipant } from "@/domain/participant";
import { workerProgress } from "@/domain/worker-progress";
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
  jobInputSchema,
  parseOrThrow,
  participantInputSchema,
  validateFile,
  type InstructionInput,
  type JobInput,
  type ParticipantInput,
} from "./schemas";
import {
  type AdminJobDetail,
  type FileDownload,
  type IssuedLink,
  type JobListFilter,
  type JobListItem,
} from "./views";

export interface AdminService {
  listJobs(filter: JobListFilter): Promise<JobListItem[]>;
  getJob(jobId: string): Promise<AdminJobDetail>;
  createJob(input: JobInput, options: { asDraft: boolean }): Promise<string>;
  updateJob(jobId: string, input: JobInput): Promise<void>;
  changeStatus(jobId: string, to: JobStatus): Promise<void>;
  closeJob(jobId: string): Promise<void>;
  addParticipant(jobId: string, input: ParticipantInput): Promise<void>;
  removeParticipant(participantId: string): Promise<void>;
  issueLink(participantId: string): Promise<IssuedLink>;
  revokeLink(participantId: string): Promise<void>;
  addComment(jobId: string, body: string): Promise<void>;
  addInstruction(jobId: string, input: InstructionInput): Promise<void>;
  updateInstruction(jobId: string, instructionId: string, input: InstructionInput): Promise<void>;
  addAttachment(jobId: string, file: File): Promise<void>;
  getAttachmentFile(attachmentId: string): Promise<FileDownload>;
  listNotifications(): Promise<Notification[]>;
  /** Csak a demóhoz: a munkalap lejárati idejét a jelenre állítja. */
  simulateExpiry(jobId: string): Promise<void>;
}

/**
 * Minden művelet a munkamenetből veszi a céget, nem a hívótól. Más cég
 * munkalapja ugyanúgy „nem található”, mint egy nem létező.
 */
export function createAdminService(deps: Dependencies): AdminService {
  function requireSession(): AdminSession {
    const session = deps.session.get();
    if (!session) throw new AppError("unauthenticated", "Jelentkezz be újra.");
    return session;
  }

  function actorOf(session: AdminSession): Actor & { role: "admin" } {
    return { role: "admin", name: session.userName, participantId: null };
  }

  async function requireJob(session: AdminSession, jobId: string): Promise<Job> {
    const job = await deps.jobs.getById(session.companyId, jobId);
    if (!job) throw new AppError("not_found", "A munkalap nem található.");
    await settlePendingSignals(deps, job);
    return syncExpiry(deps, job);
  }

  async function requireWritableJob(session: AdminSession, jobId: string): Promise<Job> {
    const job = await requireJob(session, jobId);
    if (isTerminal(job.status)) {
      throw new AppError("conflict", "Ez a munkalap archív, már nem módosítható.");
    }
    return job;
  }

  async function requireParticipant(session: AdminSession, participantId: string) {
    const participant = await deps.participants.getById(session.companyId, participantId);
    if (!participant) throw new AppError("not_found", "A résztvevő nem található.");
    const job = await requireWritableJob(session, participant.jobId);
    return { participant, job };
  }

  function validateExpiry(input: JobInput, previous: string | null): void {
    if (input.expiresAt === null || input.expiresAt === previous) return;
    if (new Date(input.expiresAt).getTime() <= deps.clock.now().getTime()) {
      throw new AppError("validation", "A lejárat a jövőben legyen.", {
        expiresAt: "A lejárat a jövőben legyen.",
      });
    }
  }

  /** A meglévő tudnivalók megőrzik a szerzőjüket, például az ügyfél által felvettek. */
  async function saveInstructions(job: Job, input: JobInput, session: AdminSession): Promise<void> {
    const existing = await deps.instructions.listByJob(job.companyId, job.id);
    const items: JobInstruction[] = input.instructions.map((item) => {
      const previous = existing.find((candidate) => candidate.id === item.id);
      if (previous) {
        const changed = previous.category !== item.category || previous.text !== item.text;
        return {
          ...previous,
          category: item.category,
          text: item.text,
          updatedAt: changed ? deps.clock.now().toISOString() : previous.updatedAt,
        };
      }
      return {
        id: deps.ids.next(),
        companyId: job.companyId,
        jobId: job.id,
        category: item.category,
        text: item.text,
        addedByRole: "admin",
        addedByName: session.userName,
        addedByParticipantId: null,
        createdAt: deps.clock.now().toISOString(),
        updatedAt: null,
      };
    });
    await deps.instructions.replaceForJob(job.companyId, job.id, items);
  }

  async function revokeActiveTokens(companyId: string, jobId: string, participantId: string) {
    const revokedAt = deps.clock.now().toISOString();
    const tokens = await deps.accessTokens.listByJob(companyId, jobId);
    const active = tokens.filter(
      (token) => token.participantId === participantId && token.revokedAt === null,
    );
    for (const token of active) {
      await deps.accessTokens.update({ ...token, revokedAt });
    }
    return active.length;
  }

  return {
    async listJobs(filter) {
      const session = requireSession();
      const stored = await deps.jobs.listByCompany(session.companyId);
      await Promise.all(stored.map((job) => settlePendingSignals(deps, job)));
      const jobs = await Promise.all(stored.map((job) => syncExpiry(deps, job)));
      const now = deps.clock.now();
      const search = filter.search?.trim().toLocaleLowerCase("hu");

      const matching = jobs.filter((job) => {
        if (filter.scope === "active" && isArchived(job, now)) return false;
        if (filter.scope === "archive" && !isArchived(job, now)) return false;
        if (filter.status && effectiveStatus(job, now) !== filter.status) return false;
        if (filter.from && job.plannedStart < filter.from) return false;
        if (filter.to && job.plannedStart > filter.to) return false;
        if (search) {
          const haystack = `${job.title} ${job.address}`.toLocaleLowerCase("hu");
          if (!haystack.includes(search)) return false;
        }
        return true;
      });

      const items = await Promise.all(
        matching.map(async (job) => {
          const [participants, events] = await Promise.all([
            deps.participants.listByJob(job.companyId, job.id),
            deps.events.listByJob(job.companyId, job.id),
          ]);
          const workers = participants.filter((item) => item.role === "worker").map(toPublicParticipant);
          return {
            ...job,
            participantCount: participants.length,
            progress: workerProgress(workers, events.filter(isSharedEvent)),
          };
        }),
      );
      return items.sort((a, b) => a.plannedStart.localeCompare(b.plannedStart));
    },

    async getJob(jobId) {
      const session = requireSession();
      const job = await requireJob(session, jobId);
      const [shared, participants, tokens, notifications, events] = await Promise.all([
        buildSharedView(deps, job),
        deps.participants.listByJob(job.companyId, job.id),
        deps.accessTokens.listByJob(job.companyId, job.id),
        deps.notifications.listByCompany(job.companyId),
        deps.events.listByJob(job.companyId, job.id),
      ]);

      return {
        ...shared,
        adminParticipants: participants.map((participant) => ({
          ...participant,
          linkState: linkStateOf(tokens.filter((token) => token.participantId === participant.id)),
        })),
        notifications: notifications.filter((item) => item.jobId === job.id),
        adminEvents: events.filter((event) => event.pendingUntil === null),
        readOnly: isTerminal(job.status),
      };
    },

    async createJob(rawInput, { asDraft }) {
      const session = requireSession();
      const input = parseOrThrow(jobInputSchema, rawInput);
      validateExpiry(input, null);

      const now = deps.clock.now().toISOString();
      const { instructions: _instructions, ...fields } = input;
      const job: Job = {
        ...fields,
        id: deps.ids.next(),
        companyId: session.companyId,
        status: asDraft ? "draft" : "scheduled",
        closedAt: null,
        createdBy: session.userId,
        createdAt: now,
        updatedAt: now,
      };
      await deps.jobs.insert(job);
      await saveInstructions(job, input, session);
      await recordEvent(deps, job, actorOf(session), { type: "job_created" });
      return job.id;
    },

    async updateJob(jobId, rawInput) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      const input = parseOrThrow(jobInputSchema, rawInput);
      validateExpiry(input, job.expiresAt);

      const { instructions: _instructions, ...fields } = input;
      const updated: Job = { ...job, ...fields, updatedAt: deps.clock.now().toISOString() };
      await deps.jobs.update(updated);
      await saveInstructions(updated, input, session);
      await recordEvent(deps, updated, actorOf(session), { type: "job_updated" });
    },

    async changeStatus(jobId, to) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      if (!canTransition(job.status, to)) {
        throw new AppError(
          "conflict",
          `${JOB_STATUS_LABELS[job.status]} állapotból nem lehet ide lépni: ${JOB_STATUS_LABELS[to]}.`,
        );
      }
      const updated: Job = { ...job, status: to, updatedAt: deps.clock.now().toISOString() };
      await deps.jobs.update(updated);
      await recordEvent(deps, updated, actorOf(session), {
        type: "status_changed",
        from: job.status,
        to,
      });
      await simulateNotifications(deps, updated, "status", actorOf(session));
    },

    async closeJob(jobId) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      const now = deps.clock.now().toISOString();
      const closed: Job = { ...job, status: "closed", closedAt: now, updatedAt: now };
      await deps.jobs.update(closed);
      await recordEvent(deps, closed, actorOf(session), {
        type: "status_changed",
        from: job.status,
        to: "closed",
      });
      await simulateNotifications(deps, closed, "status", actorOf(session));
    },

    async addParticipant(jobId, rawInput) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      const input = parseOrThrow(participantInputSchema, rawInput);
      await deps.participants.insert({
        id: deps.ids.next(),
        companyId: job.companyId,
        jobId: job.id,
        displayName: input.displayName,
        role: input.role,
        contact: input.contact,
        createdAt: deps.clock.now().toISOString(),
      });
      await recordEvent(deps, job, actorOf(session), {
        type: "participant_added",
        displayName: input.displayName,
      });
    },

    async removeParticipant(participantId) {
      const session = requireSession();
      const { participant, job } = await requireParticipant(session, participantId);
      await revokeActiveTokens(job.companyId, job.id, participant.id);
      await deps.participants.remove(job.companyId, participant.id);
      await recordEvent(deps, job, actorOf(session), {
        type: "participant_removed",
        displayName: participant.displayName,
      });
    },

    async issueLink(participantId) {
      const session = requireSession();
      const { participant, job } = await requireParticipant(session, participantId);

      await revokeActiveTokens(job.companyId, job.id, participant.id);
      const rawToken = deps.tokens.generate();
      await deps.accessTokens.insert({
        id: deps.ids.next(),
        companyId: job.companyId,
        jobId: job.id,
        participantId: participant.id,
        tokenHash: await deps.tokens.hash(rawToken),
        expiresAt: null,
        revokedAt: null,
        createdAt: deps.clock.now().toISOString(),
      });
      await recordEvent(deps, job, actorOf(session), {
        type: "link_issued",
        displayName: participant.displayName,
      });

      await deps.notifications.insert({
        id: deps.ids.next(),
        companyId: job.companyId,
        jobId: job.id,
        type: "invitation",
        recipientName: participant.displayName,
        channel: "email",
        status: participant.contact ? "simulated" : "no_contact",
        preview: notificationPreview("invitation", job.title),
        createdAt: deps.clock.now().toISOString(),
      });

      return { rawToken, path: `/munkalap/${rawToken}` };
    },

    async revokeLink(participantId) {
      const session = requireSession();
      const { participant, job } = await requireParticipant(session, participantId);
      const revoked = await revokeActiveTokens(job.companyId, job.id, participant.id);
      if (revoked === 0) throw new AppError("conflict", "Ehhez a résztvevőhöz nincs aktív link.");
      await recordEvent(deps, job, actorOf(session), {
        type: "link_revoked",
        displayName: participant.displayName,
      });
    },

    async addComment(jobId, rawBody) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      const body = parseOrThrow(commentBodySchema, rawBody);
      await deps.comments.insert({
        id: deps.ids.next(),
        companyId: job.companyId,
        jobId: job.id,
        authorRole: "admin",
        authorName: session.userName,
        authorParticipantId: null,
        body,
        createdAt: deps.clock.now().toISOString(),
      });
      await simulateNotifications(deps, job, "comment", actorOf(session));
    },

    async addInstruction(jobId, rawInput) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      const input = parseOrThrow(instructionInputSchema, rawInput);
      await appendInstruction(deps, job, actorOf(session), input);
    },

    async updateInstruction(jobId, instructionId, rawInput) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      const input = parseOrThrow(instructionInputSchema, rawInput);
      const existing = await deps.instructions.listByJob(job.companyId, job.id);
      if (!existing.some((item) => item.id === instructionId)) {
        throw new AppError("not_found", "A tudnivaló nem található.");
      }
      await reviseInstruction(deps, job, actorOf(session), instructionId, input);
    },

    async addAttachment(jobId, file) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      validateFile(file);
      await storeAttachment(deps, job, actorOf(session), file);
    },

    async getAttachmentFile(attachmentId) {
      const session = requireSession();
      const attachment = await deps.attachments.getById(session.companyId, attachmentId);
      const blob = attachment && (await deps.files.get(attachment.storagePath));
      if (!attachment || !blob) throw new AppError("not_found", "A fájl nem található.");
      return { blob, fileName: attachment.fileName, mimeType: attachment.mimeType };
    },

    async listNotifications() {
      const session = requireSession();
      const jobs = await deps.jobs.listByCompany(session.companyId);
      await Promise.all(jobs.map((job) => settlePendingSignals(deps, job)));
      const items = await deps.notifications.listByCompany(session.companyId);
      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async simulateExpiry(jobId) {
      const session = requireSession();
      const job = await requireWritableJob(session, jobId);
      const now = deps.clock.now().toISOString();
      await deps.jobs.update({ ...job, expiresAt: now, updatedAt: now });
      const stored = await requireJob(session, jobId);
      await simulateNotifications(deps, stored, "status", actorOf(session));
    },
  };
}
