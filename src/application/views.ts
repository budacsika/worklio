import { type LinkState } from "@/domain/access";
import { type Attachment, type FeedItem, type JobEvent } from "@/domain/activity";
import { type WorkerProgress } from "@/domain/worker-progress";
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

export interface ExternalSheetView extends SharedJobView {
  me: PublicParticipant;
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
