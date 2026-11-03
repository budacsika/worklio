import { type AccessToken } from "@/domain/access";
import { type Attachment, type Comment, type JobEvent } from "@/domain/activity";
import { type Company, type CompanyUser } from "@/domain/company";
import { type Job, type JobInstruction } from "@/domain/job";
import { type Notification } from "@/domain/notification";
import { type JobParticipant } from "@/domain/participant";

export interface MockTables {
  companies: Company[];
  users: CompanyUser[];
  jobs: Job[];
  instructions: JobInstruction[];
  participants: JobParticipant[];
  accessTokens: AccessToken[];
  comments: Comment[];
  attachments: Attachment[];
  events: JobEvent[];
  notifications: Notification[];
}

export interface StringStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DB_KEY = "worklio.demo.db.v2";

/** Minden művelet friss állapotot olvas, így több böngészőfül is ugyanazt látja. */
export class MockDb {
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly storage: StringStorage,
    private readonly seed: () => MockTables,
    private readonly broadcast: () => void = () => {},
  ) {}

  read(): MockTables {
    const raw = this.storage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as MockTables;
    const tables = this.seed();
    this.storage.setItem(DB_KEY, JSON.stringify(tables));
    return tables;
  }

  write(mutate: (tables: MockTables) => void): void {
    const tables = this.read();
    mutate(tables);
    try {
      this.storage.setItem(DB_KEY, JSON.stringify(tables));
    } catch {
      throw new Error("A böngésző tárhelye megtelt. Állítsd vissza a demóadatokat.");
    }
    this.notifyLocal();
    this.broadcast();
  }

  reset(): void {
    this.storage.removeItem(DB_KEY);
    this.notifyLocal();
    this.broadcast();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyLocal(): void {
    for (const listener of this.listeners) listener();
  }
}
