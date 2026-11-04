import { type AccessToken } from "@/domain/access";
import { type Attachment, type Comment, type JobEvent } from "@/domain/activity";
import { type AdminSession, type Company, type CompanyUser } from "@/domain/company";
import { type Job, type JobInstruction } from "@/domain/job";
import { type Notification } from "@/domain/notification";
import { type JobParticipant } from "@/domain/participant";

/*
 * Adattár-szerződések. Minden olvasás és írás céghez kötött, így a mock és a
 * későbbi Supabase-adapter ugyanazt a határt követi. Az egyetlen kivétel a
 * `findByHash`: a külső hozzáférés a tokenből állapítja meg a céget.
 */

export interface CompanyRepository {
  list(): Promise<Company[]>;
  getById(companyId: string): Promise<Company | null>;
  listUsers(companyId: string): Promise<CompanyUser[]>;
}

export interface JobRepository {
  listByCompany(companyId: string): Promise<Job[]>;
  getById(companyId: string, jobId: string): Promise<Job | null>;
  insert(job: Job): Promise<void>;
  update(job: Job): Promise<void>;
}

export interface InstructionRepository {
  listByJob(companyId: string, jobId: string): Promise<JobInstruction[]>;
  replaceForJob(companyId: string, jobId: string, items: JobInstruction[]): Promise<void>;
}

export interface ParticipantRepository {
  listByJob(companyId: string, jobId: string): Promise<JobParticipant[]>;
  getById(companyId: string, participantId: string): Promise<JobParticipant | null>;
  insert(participant: JobParticipant): Promise<void>;
  remove(companyId: string, participantId: string): Promise<void>;
}

export interface AccessTokenRepository {
  findByHash(tokenHash: string): Promise<AccessToken | null>;
  listByJob(companyId: string, jobId: string): Promise<AccessToken[]>;
  insert(token: AccessToken): Promise<void>;
  update(token: AccessToken): Promise<void>;
}

export interface CommentRepository {
  listByJob(companyId: string, jobId: string): Promise<Comment[]>;
  insert(comment: Comment): Promise<void>;
}

export interface AttachmentRepository {
  listByJob(companyId: string, jobId: string): Promise<Attachment[]>;
  getById(companyId: string, attachmentId: string): Promise<Attachment | null>;
  insert(attachment: Attachment): Promise<void>;
}

export interface JobEventRepository {
  listByJob(companyId: string, jobId: string): Promise<JobEvent[]>;
  insert(event: JobEvent): Promise<void>;
  update(event: JobEvent): Promise<void>;
  remove(companyId: string, eventId: string): Promise<void>;
  /** A lejárt visszavonási idejű jelzéseket egy lépésben rögzíti, és visszaadja őket. */
  settleDue(companyId: string, jobId: string, now: string): Promise<JobEvent[]>;
}

export interface NotificationRepository {
  listByCompany(companyId: string): Promise<Notification[]>;
  insert(notification: Notification): Promise<void>;
}

export interface FileStore {
  put(storagePath: string, file: Blob): Promise<void>;
  get(storagePath: string): Promise<Blob | null>;
}

export interface SessionStore {
  get(): AdminSession | null;
  set(session: AdminSession): void;
  clear(): void;
}

export interface Clock {
  now(): Date;
}

export interface TokenService {
  generate(): string;
  hash(rawToken: string): Promise<string>;
}

export interface IdGenerator {
  next(): string;
}

export interface Dependencies {
  companies: CompanyRepository;
  jobs: JobRepository;
  instructions: InstructionRepository;
  participants: ParticipantRepository;
  accessTokens: AccessTokenRepository;
  comments: CommentRepository;
  attachments: AttachmentRepository;
  events: JobEventRepository;
  notifications: NotificationRepository;
  files: FileStore;
  session: SessionStore;
  clock: Clock;
  tokens: TokenService;
  ids: IdGenerator;
}
