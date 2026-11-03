import { type ActorRole } from "./participant";

export const JOB_STATUSES = [
  "draft",
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
  "closed",
  "expired",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  draft: "Vázlat",
  scheduled: "Ütemezett",
  in_progress: "Folyamatban",
  completed: "Elvégezve",
  cancelled: "Lemondva",
  closed: "Lezárva",
  expired: "Lejárt",
};

export interface Job {
  id: string;
  companyId: string;
  title: string;
  address: string;
  plannedStart: string;
  plannedEnd: string;
  arrivalWindowStart: string | null;
  arrivalWindowEnd: string | null;
  description: string;
  status: JobStatus;
  expiresAt: string | null;
  closedAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const INSTRUCTION_CATEGORIES = ["access", "keys", "safety", "parking", "other"] as const;

export type InstructionCategory = (typeof INSTRUCTION_CATEGORIES)[number];

export const INSTRUCTION_CATEGORY_LABELS: Record<InstructionCategory, string> = {
  access: "Bejutás",
  keys: "Kulcs",
  safety: "Biztonság",
  parking: "Parkolás",
  other: "Egyéb",
};

export interface JobInstruction {
  id: string;
  companyId: string;
  jobId: string;
  category: InstructionCategory;
  text: string;
  addedByRole: ActorRole;
  addedByName: string;
  /** Külső szerzőnél a tokenből azonosított résztvevő: csak ő szerkesztheti a saját tudnivalóját. */
  addedByParticipantId: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export const MAX_INSTRUCTIONS_PER_JOB = 20;

/** Az admin által kézzel választható átmenetek. A `closed` külön művelet, az `expired` az időből adódik. */
const MANUAL_TRANSITIONS: Record<JobStatus, readonly JobStatus[]> = {
  draft: ["scheduled", "cancelled"],
  scheduled: ["in_progress", "completed", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: ["in_progress"],
  cancelled: [],
  closed: [],
  expired: [],
};

export function allowedManualTransitions(status: JobStatus): readonly JobStatus[] {
  return MANUAL_TRANSITIONS[status];
}

export function canTransition(from: JobStatus, to: JobStatus): boolean {
  return MANUAL_TRANSITIONS[from].includes(to);
}

export function isTerminal(status: JobStatus): boolean {
  return status === "closed" || status === "expired";
}

export function hasExpired(job: Pick<Job, "expiresAt">, now: Date): boolean {
  return job.expiresAt !== null && new Date(job.expiresAt).getTime() <= now.getTime();
}

/**
 * A tényleges állapot az aktuális időből is következik, így a lejárat akkor is
 * érvényesül, ha a tárolt státuszt még semmi nem frissítette.
 */
export function effectiveStatus(job: Pick<Job, "status" | "expiresAt">, now: Date): JobStatus {
  if (isTerminal(job.status)) return job.status;
  return hasExpired(job, now) ? "expired" : job.status;
}

export function isArchived(job: Pick<Job, "status" | "expiresAt">, now: Date): boolean {
  return isTerminal(effectiveStatus(job, now));
}
