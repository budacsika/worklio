import { buildFeed, isSharedEvent, type JobEvent, type JobEventData } from "@/domain/activity";
import { AppError } from "@/domain/errors";
import {
  effectiveStatus,
  hasExpired,
  isTerminal,
  MAX_INSTRUCTIONS_PER_JOB,
  type Job,
} from "@/domain/job";
import { notificationPreview, type NotificationType } from "@/domain/notification";
import { type ActorRole, toPublicParticipant } from "@/domain/participant";
import { workerProgress } from "@/domain/worker-progress";
import { type Dependencies } from "./ports";
import { type InstructionInput } from "./schemas";
import { type SharedJobView } from "./views";

export interface Actor {
  role: ActorRole | "system";
  name: string;
  participantId: string | null;
}

export const SYSTEM_ACTOR: Actor = { role: "system", name: "Rendszer", participantId: null };

export async function recordEvent(
  deps: Dependencies,
  job: Job,
  actor: Actor,
  data: JobEventData,
  pendingUntil: string | null = null,
): Promise<void> {
  const event: JobEvent = {
    id: deps.ids.next(),
    companyId: job.companyId,
    jobId: job.id,
    participantId: actor.participantId,
    actorRole: actor.role,
    actorName: actor.name,
    createdAt: deps.clock.now().toISOString(),
    pendingUntil,
    data,
  };
  await deps.events.insert(event);
}

/** M1-ben nem küld semmit, csak szimulált naplóbejegyzést készít. */
export async function simulateNotifications(
  deps: Dependencies,
  job: Job,
  type: NotificationType,
  actor: Actor,
): Promise<void> {
  const participants = await deps.participants.listByJob(job.companyId, job.id);
  const createdAt = deps.clock.now().toISOString();
  const preview = notificationPreview(type, job.title);

  for (const participant of participants) {
    if (participant.id === actor.participantId) continue;
    await deps.notifications.insert({
      id: deps.ids.next(),
      companyId: job.companyId,
      jobId: job.id,
      type,
      recipientName: participant.displayName,
      channel: "email",
      status: participant.contact ? "simulated" : "no_contact",
      preview,
      createdAt,
    });
  }

  if (actor.role !== "admin") {
    await deps.notifications.insert({
      id: deps.ids.next(),
      companyId: job.companyId,
      jobId: job.id,
      type,
      recipientName: "Adminisztrátor",
      channel: "email",
      status: "simulated",
      preview,
      createdAt,
    });
  }
}

/** A lejárt munkát véglegesíti. A hozzáférést ettől függetlenül az aktuális idő dönti el. */
export async function syncExpiry(deps: Dependencies, job: Job): Promise<Job> {
  const now = deps.clock.now();
  if (isTerminal(job.status) || !hasExpired(job, now)) return job;

  const expired: Job = { ...job, status: "expired", updatedAt: now.toISOString() };
  await deps.jobs.update(expired);
  await recordEvent(deps, expired, SYSTEM_ACTOR, {
    type: "status_changed",
    from: job.status,
    to: "expired",
  });
  return expired;
}

/**
 * A visszavonási idő után rögzül a jelzés, és ekkor megy ki az értesítés.
 * Háttérfeladat nélkül, minden olvasásnál lefut, így akkor sem vész el, ha a
 * szakember közben bezárta az oldalt.
 */
export async function settlePendingSignals(deps: Dependencies, job: Job): Promise<void> {
  const settled = await deps.events.settleDue(job.companyId, job.id, deps.clock.now().toISOString());
  for (const event of settled) {
    await simulateNotifications(deps, job, event.data.type === "delayed" ? "delay" : "progress", {
      role: event.actorRole,
      name: event.actorName,
      participantId: event.participantId,
    });
  }
}

export async function buildSharedView(deps: Dependencies, job: Job): Promise<SharedJobView> {
  const { companyId, id: jobId } = job;
  const [company, instructions, participants, attachments, comments, events] = await Promise.all([
    deps.companies.getById(companyId),
    deps.instructions.listByJob(companyId, jobId),
    deps.participants.listByJob(companyId, jobId),
    deps.attachments.listByJob(companyId, jobId),
    deps.comments.listByJob(companyId, jobId),
    deps.events.listByJob(companyId, jobId),
  ]);
  if (!company) throw new AppError("not_found", "A cég nem található.");

  const sharedEvents = events.filter(isSharedEvent);
  const publicParticipants = participants.map(toPublicParticipant);
  const { createdBy: _createdBy, ...sharedJob } = job;

  return {
    company: { name: company.name, timezone: company.timezone },
    job: { ...sharedJob, status: effectiveStatus(job, deps.clock.now()) },
    instructions,
    participants: publicParticipants,
    attachments,
    feed: buildFeed(comments, sharedEvents),
    progress: workerProgress(
      publicParticipants.filter((participant) => participant.role === "worker"),
      sharedEvents,
    ),
  };
}

/** Új tudnivaló felvétele a munkalap létrehozása után, admin vagy ügyfél által. */
export async function appendInstruction(
  deps: Dependencies,
  job: Job,
  actor: Actor & { role: ActorRole },
  input: InstructionInput,
): Promise<void> {
  const existing = await deps.instructions.listByJob(job.companyId, job.id);
  if (existing.length >= MAX_INSTRUCTIONS_PER_JOB) {
    throw new AppError("conflict", `Legfeljebb ${MAX_INSTRUCTIONS_PER_JOB} tudnivaló adható meg.`);
  }
  await deps.instructions.replaceForJob(job.companyId, job.id, [
    ...existing,
    {
      id: deps.ids.next(),
      companyId: job.companyId,
      jobId: job.id,
      category: input.category,
      text: input.text,
      addedByRole: actor.role,
      addedByName: actor.name,
      addedByParticipantId: actor.participantId,
      createdAt: deps.clock.now().toISOString(),
      updatedAt: null,
    },
  ]);
  await recordEvent(deps, job, actor, { type: "instruction_added", category: input.category });
  await simulateNotifications(deps, job, "instruction", actor);
}

/** Mindenki látja, hogy a tudnivaló változott, ezért értesítést is küld. */
export async function reviseInstruction(
  deps: Dependencies,
  job: Job,
  actor: Actor,
  instructionId: string,
  input: InstructionInput,
): Promise<void> {
  const existing = await deps.instructions.listByJob(job.companyId, job.id);
  await deps.instructions.replaceForJob(
    job.companyId,
    job.id,
    existing.map((item) =>
      item.id === instructionId
        ? { ...item, ...input, updatedAt: deps.clock.now().toISOString() }
        : item,
    ),
  );
  await recordEvent(deps, job, actor, { type: "instruction_updated", category: input.category });
  await simulateNotifications(deps, job, "instruction_updated", actor);
}

export async function storeAttachment(
  deps: Dependencies,
  job: Job,
  actor: Actor,
  file: File,
): Promise<void> {
  const id = deps.ids.next();
  const storagePath = `${job.companyId}/${job.id}/${id}`;
  await deps.files.put(storagePath, file);
  await deps.attachments.insert({
    id,
    companyId: job.companyId,
    jobId: job.id,
    uploaderRole: actor.role === "system" ? "admin" : actor.role,
    uploaderName: actor.name,
    storagePath,
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
    createdAt: deps.clock.now().toISOString(),
  });
  await recordEvent(deps, job, actor, { type: "attachment_added", fileName: file.name });
  await simulateNotifications(deps, job, "attachment", actor);
}
