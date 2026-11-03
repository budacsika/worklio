import { type ActorRole } from "./participant";
import { type JobStatus } from "./job";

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

export const QUICK_STATUS_KINDS = ["on_the_way", "arrived", "delayed", "finished"] as const;

export type QuickStatusKind = (typeof QUICK_STATUS_KINDS)[number];

export const DELAY_OPTIONS_MINUTES = [10, 20, 30, 60] as const;

export function quickStatusText(kind: QuickStatusKind, delayMinutes: number | null): string {
  switch (kind) {
    case "on_the_way":
      return "Úton vagyok";
    case "arrived":
      return "Megérkeztem";
    case "delayed":
      return `${delayMinutes ?? 0} percet késem`;
    case "finished":
      return "Elkészültem a munkával";
  }
}

export type JobEventData =
  | { type: "job_created" }
  | { type: "job_updated" }
  | { type: "status_changed"; from: JobStatus; to: JobStatus }
  | { type: "quick_status"; kind: QuickStatusKind; delayMinutes: number | null }
  | { type: "attachment_added"; fileName: string }
  | { type: "participant_added"; displayName: string }
  | { type: "participant_removed"; displayName: string }
  | { type: "link_issued"; displayName: string }
  | { type: "link_revoked"; displayName: string };

export type JobEvent = {
  id: string;
  companyId: string;
  jobId: string;
  actorRole: ActorRole | "system";
  actorName: string;
  createdAt: string;
  data: JobEventData;
};

/** A linkkezelés adminisztrációs biztonsági adat, a közös munkalapon nem jelenik meg. */
const ADMIN_ONLY_EVENTS: ReadonlySet<JobEventData["type"]> = new Set(["link_issued", "link_revoked"]);

export function isSharedEvent(event: JobEvent): boolean {
  return !ADMIN_ONLY_EVENTS.has(event.data.type);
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

/** A legutóbbi késésjelzés. A késés üzenet, az eredeti időpontot nem írja át. */
export function latestDelay(events: readonly JobEvent[]): JobEvent | null {
  let latest: JobEvent | null = null;
  for (const event of events) {
    if (event.data.type !== "quick_status") continue;
    if (event.data.kind === "delayed" && (!latest || event.createdAt >= latest.createdAt)) {
      latest = event;
    }
    if (event.data.kind === "arrived" && latest && event.createdAt >= latest.createdAt) {
      latest = null;
    }
  }
  return latest;
}
