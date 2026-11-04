import {
  type AccessTokenRepository,
  type AttachmentRepository,
  type CommentRepository,
  type CompanyRepository,
  type InstructionRepository,
  type JobEventRepository,
  type JobRepository,
  type NotificationRepository,
  type ParticipantRepository,
} from "@/application/ports";
import { type JobEvent } from "@/domain/activity";
import { type MockDb, type MockTables } from "./mock-db";

/** Az élő adatbázis-korlát megfelelője: a kapcsolt rekord cége egyezzen a munkalapéval. */
function assertSameCompany(tables: MockTables, companyId: string, jobId: string): void {
  const job = tables.jobs.find((item) => item.id === jobId);
  if (!job || job.companyId !== companyId) {
    throw new Error("Adatintegritási hiba: a rekord cége nem egyezik a munkalapéval.");
  }
}

type Scoped = { companyId: string; jobId: string };

function byJob<T extends Scoped>(items: T[], companyId: string, jobId: string): T[] {
  return items.filter((item) => item.companyId === companyId && item.jobId === jobId);
}

export function createMockRepositories(db: MockDb) {
  const companies: CompanyRepository = {
    list: async () => db.read().companies,
    getById: async (companyId) => db.read().companies.find((item) => item.id === companyId) ?? null,
    listUsers: async (companyId) => db.read().users.filter((item) => item.companyId === companyId),
  };

  const jobs: JobRepository = {
    listByCompany: async (companyId) =>
      db.read().jobs.filter((item) => item.companyId === companyId),
    getById: async (companyId, jobId) =>
      db.read().jobs.find((item) => item.id === jobId && item.companyId === companyId) ?? null,
    insert: async (job) => db.write((tables) => void tables.jobs.push(job)),
    update: async (job) =>
      db.write((tables) => {
        assertSameCompany(tables, job.companyId, job.id);
        tables.jobs = tables.jobs.map((item) => (item.id === job.id ? job : item));
      }),
  };

  const instructions: InstructionRepository = {
    listByJob: async (companyId, jobId) => byJob(db.read().instructions, companyId, jobId),
    replaceForJob: async (companyId, jobId, items) =>
      db.write((tables) => {
        assertSameCompany(tables, companyId, jobId);
        tables.instructions = [
          ...tables.instructions.filter((item) => item.jobId !== jobId),
          ...items,
        ];
      }),
  };

  const participants: ParticipantRepository = {
    listByJob: async (companyId, jobId) => byJob(db.read().participants, companyId, jobId),
    getById: async (companyId, participantId) =>
      db
        .read()
        .participants.find((item) => item.id === participantId && item.companyId === companyId) ??
      null,
    insert: async (participant) =>
      db.write((tables) => {
        assertSameCompany(tables, participant.companyId, participant.jobId);
        tables.participants.push(participant);
      }),
    remove: async (companyId, participantId) =>
      db.write((tables) => {
        tables.participants = tables.participants.filter(
          (item) => !(item.id === participantId && item.companyId === companyId),
        );
      }),
  };

  const accessTokens: AccessTokenRepository = {
    findByHash: async (tokenHash) =>
      db.read().accessTokens.find((item) => item.tokenHash === tokenHash) ?? null,
    listByJob: async (companyId, jobId) => byJob(db.read().accessTokens, companyId, jobId),
    insert: async (token) =>
      db.write((tables) => {
        assertSameCompany(tables, token.companyId, token.jobId);
        tables.accessTokens.push(token);
      }),
    update: async (token) =>
      db.write((tables) => {
        tables.accessTokens = tables.accessTokens.map((item) =>
          item.id === token.id ? token : item,
        );
      }),
  };

  const comments: CommentRepository = {
    listByJob: async (companyId, jobId) => byJob(db.read().comments, companyId, jobId),
    insert: async (comment) =>
      db.write((tables) => {
        assertSameCompany(tables, comment.companyId, comment.jobId);
        tables.comments.push(comment);
      }),
  };

  const attachments: AttachmentRepository = {
    listByJob: async (companyId, jobId) => byJob(db.read().attachments, companyId, jobId),
    getById: async (companyId, attachmentId) =>
      db
        .read()
        .attachments.find((item) => item.id === attachmentId && item.companyId === companyId) ??
      null,
    insert: async (attachment) =>
      db.write((tables) => {
        assertSameCompany(tables, attachment.companyId, attachment.jobId);
        tables.attachments.push(attachment);
      }),
  };

  const events: JobEventRepository = {
    listByJob: async (companyId, jobId) => byJob(db.read().events, companyId, jobId),
    insert: async (event) =>
      db.write((tables) => {
        assertSameCompany(tables, event.companyId, event.jobId);
        tables.events.push(event);
      }),
    update: async (event) =>
      db.write((tables) => {
        assertSameCompany(tables, event.companyId, event.jobId);
        tables.events = tables.events.map((item) => (item.id === event.id ? event : item));
      }),
    remove: async (companyId, eventId) =>
      db.write((tables) => {
        tables.events = tables.events.filter(
          (item) => !(item.id === eventId && item.companyId === companyId),
        );
      }),
    settleDue: async (companyId, jobId, now) => {
      const isDue = (item: JobEvent) =>
        item.companyId === companyId &&
        item.jobId === jobId &&
        item.pendingUntil !== null &&
        item.pendingUntil <= now;
      // Csak akkor ír, ha van mit rögzíteni: az olvasások így nem indítanak újabb frissítést.
      if (!db.read().events.some(isDue)) return [];

      const settled: JobEvent[] = [];
      db.write((tables) => {
        tables.events = tables.events.map((item) => {
          if (!isDue(item)) return item;
          const next = { ...item, pendingUntil: null };
          settled.push(next);
          return next;
        });
      });
      return settled;
    },
  };

  const notifications: NotificationRepository = {
    listByCompany: async (companyId) =>
      db.read().notifications.filter((item) => item.companyId === companyId),
    insert: async (notification) =>
      db.write((tables) => {
        assertSameCompany(tables, notification.companyId, notification.jobId);
        tables.notifications.push(notification);
      }),
  };

  return {
    companies,
    jobs,
    instructions,
    participants,
    accessTokens,
    comments,
    attachments,
    events,
    notifications,
  };
}
