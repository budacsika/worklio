import { type LinkState } from "@/domain/access";
import { type Attachment, type FeedItem, type JobEvent, type WorkerSignalData } from "@/domain/activity";
import { type WorkerProgress, type WorkerStage } from "@/domain/worker-progress";
import { type AdminSession, type Company } from "@/domain/company";
import { type Job, type JobInstruction, type JobStatus } from "@/domain/job";
import { type Notification } from "@/domain/notification";
import { type JobParticipant, type PublicParticipant } from "@/domain/participant";

export type SharedJob = Omit<Job, "createdBy">;

/** A munkalap közös tartalma: admin és külső résztvevő ugyanezt látja. */
export interface SharedJobView {
  company: Pick<Company, "name" | "timezone">;
  job: SharedJob;
  instructions: JobInstruction[];
  participants: PublicParticipant[];
  attachments: Attachment[];
  feed: FeedItem[];
  progress: WorkerProgress[];
}

/** A még visszavonható saját jelzés, ezt csak a küldője látja. */
export interface PendingSignal {
  eventId: string;
  data: WorkerSignalData;
  undoUntil: string;
}

export interface ExternalSheetView extends SharedJobView {
  me: PublicParticipant;
  /** A saját állapot a várakozó jelzéssel együtt, a gombokhoz. */
  ownStage: WorkerStage;
  ownProgress: WorkerProgress;
  pendingSignal: PendingSignal | null;
}

export interface AdminParticipantView extends JobParticipant {
  linkState: LinkState;
}

export interface AdminJobDetail extends SharedJobView {
  adminParticipants: AdminParticipantView[];
  notifications: Notification[];
  adminEvents: JobEvent[];
  readOnly: boolean;
}

export interface JobListItem extends Job {
  participantCount: number;
  progress: WorkerProgress[];
}

export interface JobListFilter {
  scope: "active" | "archive" | "all";
  search?: string;
  status?: JobStatus;
  from?: string;
  to?: string;
}

export interface CurrentAdmin {
  session: AdminSession;
  company: Company;
}

export interface IssuedLink {
  rawToken: string;
  path: string;
}

export interface FileDownload {
  blob: Blob;
  fileName: string;
  mimeType: string;
}
