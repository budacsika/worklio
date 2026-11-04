import { type InstructionCategory, type JobStatus } from "./job";
import { type ActorRole } from "./participant";

export interface Comment {
  id: string;
  companyId: string;
  jobId: string;
  authorRole: ActorRole;
  authorName: string;
  /** Külső szerző esetén a tokenből azonosított résztvevő, soha nem kliens által megadott érték. */
  authorParticipantId: string | null;
  body: string;
  createdAt: string;
}

export const ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export interface Attachment {
  id: string;
  companyId: string;
  jobId: string;
  uploaderRole: ActorRole;
  uploaderName: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

/** A munkát végző résztvevő saját előrehaladási jelzései. A munkalap státuszát nem változtatják. */
export const WORKER_SIGNALS = ["on_the_way", "arrived", "delayed", "finished"] as const;

export type WorkerSignal = (typeof WORKER_SIGNALS)[number];

export const DELAY_OPTIONS_MINUTES = [10, 20, 30, 60] as const;

export const MAX_DELAY_MINUTES = 600;

/** Ennyi ideig vonható vissza a jelzés, addig csak a küldője látja. */
export const SIGNAL_UNDO_WINDOW_SECONDS = 10;

export type WorkerSignalData =
  | { type: "on_the_way" }
  | { type: "arrived" }
  | { type: "delayed"; delayMinutes: number; expectedArrivalAt: string | null }
  | { type: "finished" };

export type JobEventData =
  | { type: "job_created" }
  | { type: "job_updated" }
  | { type: "status_changed"; from: JobStatus; to: JobStatus }
  | WorkerSignalData
  | { type: "attachment_added"; fileName: string }
  /** A tudnivaló szövege szándékosan nincs az eseményben, az csak a munkalapon látszik. */
  | { type: "instruction_added"; category: InstructionCategory }
  | { type: "instruction_updated"; category: InstructionCategory }
  | { type: "participant_added"; displayName: string }
  | { type: "participant_removed"; displayName: string }
  | { type: "link_issued"; displayName: string }
  | { type: "link_revoked"; displayName: string };

export type JobEvent = {
  id: string;
  companyId: string;
  jobId: string;
  /** A munkalap résztvevője, ha az esemény tőle származik. */
  participantId: string | null;
  actorRole: ActorRole | "system";
  actorName: string;
  createdAt: string;
  /** Eddig visszavonható a jelzés. `null`: az esemény rögzült tény. */
  pendingUntil: string | null;
  data: JobEventData;
};

export function isWorkerSignal(data: JobEventData): data is WorkerSignalData {
  return (WORKER_SIGNALS as readonly string[]).includes(data.type);
}

/** A linkkezelés adminisztrációs biztonsági adat, a közös munkalapon nem jelenik meg. */
const ADMIN_ONLY_EVENTS: ReadonlySet<JobEventData["type"]> = new Set(["link_issued", "link_revoked"]);

export function isSharedEvent(event: JobEvent): boolean {
  return event.pendingUntil === null && !ADMIN_ONLY_EVENTS.has(event.data.type);
}

export type FeedItem =
  | { kind: "comment"; id: string; createdAt: string; comment: Comment }
  | { kind: "event"; id: string; createdAt: string; event: JobEvent };

export function buildFeed(comments: readonly Comment[], events: readonly JobEvent[]): FeedItem[] {
  const items: FeedItem[] = [
    ...comments.map((comment): FeedItem => ({
      kind: "comment",
      id: comment.id,
      createdAt: comment.createdAt,
      comment,
    })),
    ...events.map((event): FeedItem => ({
      kind: "event",
      id: event.id,
      createdAt: event.createdAt,
      event,
    })),
  ];
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
