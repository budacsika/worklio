import { addDays, setHours, setMinutes, startOfDay } from "date-fns";
import { type Attachment, type Comment, type JobEvent, type WorkerSignalData } from "@/domain/activity";
import { type Job, type JobInstruction, type JobStatus } from "@/domain/job";
import { type JobParticipant } from "@/domain/participant";
import { type MockTables } from "./mock-db";

export const SEED_FILE_PREFIX = "seed/";

const COMPANY_A = "company-demo-windows";
const COMPANY_B = "company-demo-hvac";

interface SeedJob {
  id: string;
  companyId: string;
  title: string;
  address: string;
  dayOffset: number;
  startHour: number;
  durationHours: number;
  description: string;
  status: JobStatus;
  /** Napokban a mostani időhöz képest. */
  expiresInDays?: number;
  instructions?: Array<Pick<JobInstruction, "category" | "text"> & { addedBy?: string }>;
  participants?: Array<Pick<JobParticipant, "displayName" | "role" | "contact">>;
  comments?: Array<{ author: string; role: Comment["authorRole"]; body: string; hoursAgo: number }>;
  attachment?: string;
  signals?: Array<{ worker: string; hoursAgo: number; data: WorkerSignalData }>;
}

const SEED_JOBS: SeedJob[] = [
  {
    id: "job-a-1",
    companyId: COMPANY_A,
    title: "Ablakcsere – nappali és hálószoba",
    address: "Minta utca 12., 1111 Budapest",
    dayOffset: 0,
    startHour: 9,
    durationHours: 4,
    status: "in_progress",
    description: "Két darab kétszárnyú ablak cseréje, párkány visszaépítéssel.",
    instructions: [
      { category: "access", text: "A kapucsengőn a 12-es gombot nyomd meg." },
      { category: "safety", text: "A lépcsőház festés alatt áll, a korlát nedves lehet." },
      { category: "parking", text: "Parkolni az udvarban, a kapu melletti helyen lehet.", addedBy: "Réka" },
    ],
    participants: [
      { displayName: "Réka", role: "customer", contact: "reka@example.com" },
      { displayName: "K. Gábor", role: "worker", contact: "gabor@example.com" },
      { displayName: "Tamás", role: "worker", contact: null },
    ],
    comments: [
      { author: "Réka", role: "customer", body: "A kutya a kertben lesz, nyugodtan jöhettek.", hoursAgo: 20 },
      { author: "Demó Admin", role: "admin", body: "Köszönjük, a csapat 9 körül érkezik.", hoursAgo: 19 },
    ],
    attachment: "felmeresi-lap.pdf",
    signals: [
      { worker: "K. Gábor", hoursAgo: 2, data: { type: "on_the_way" } },
      { worker: "K. Gábor", hoursAgo: 1, data: { type: "arrived" } },
      { worker: "Tamás", hoursAgo: 0.5, data: { type: "on_the_way" } },
    ],
  },
  {
    id: "job-a-2",
    companyId: COMPANY_A,
    title: "Redőny javítása",
    address: "Példa tér 3., 2000 Szentendre",
    dayOffset: 1,
    startHour: 13,
    durationHours: 2,
    status: "scheduled",
    description: "A konyhai redőny elakad félúton, gurtni ellenőrzése és csere.",
    expiresInDays: 14,
    instructions: [{ category: "keys", text: "A kulcs a szomszédnál van, 2. ajtó." }],
    participants: [
      { displayName: "B. Anna", role: "customer", contact: null },
      { displayName: "Tamás", role: "worker", contact: null },
    ],
  },
  {
    id: "job-a-3",
    companyId: COMPANY_A,
    title: "Bejárati ajtó beállítása",
    address: "Teszt köz 7., 1051 Budapest",
    dayOffset: 3,
    startHour: 10,
    durationHours: 1,
    status: "scheduled",
    description: "Az ajtó szorul, zsanér és zár beállítása.",
    participants: [{ displayName: "Márton", role: "customer", contact: "marton@example.com" }],
  },
  {
    id: "job-a-4",
    companyId: COMPANY_A,
    title: "Felmérés – teraszajtó",
    address: "Képzelt út 21., 2030 Érd",
    dayOffset: 6,
    startHour: 15,
    durationHours: 1,
    status: "draft",
    description: "Ajánlatkérés alapján helyszíni felmérés.",
  },
  {
    id: "job-a-5",
    companyId: COMPANY_A,
    title: "Szúnyogháló felszerelése",
    address: "Minta utca 40., 1111 Budapest",
    dayOffset: -2,
    startHour: 11,
    durationHours: 1,
    status: "completed",
    description: "Három ablakra fix szúnyogháló.",
    participants: [{ displayName: "Zsófi", role: "customer", contact: null }],
  },
  {
    id: "job-a-6",
    companyId: COMPANY_A,
    title: "Tetőablak szigetelése",
    address: "Példa tér 9., 2000 Szentendre",
    dayOffset: -9,
    startHour: 8,
    durationHours: 3,
    status: "closed",
    description: "Beázás miatt szigetelés cseréje.",
    participants: [{ displayName: "Péter", role: "customer", contact: null }],
    comments: [{ author: "Péter", role: "customer", body: "Köszönöm, minden rendben.", hoursAgo: 200 }],
  },
  {
    id: "job-a-7",
    companyId: COMPANY_A,
    title: "Garanciális ellenőrzés",
    address: "Teszt köz 15., 1051 Budapest",
    dayOffset: -6,
    startHour: 14,
    durationHours: 1,
    status: "scheduled",
    description: "Éves garanciális átvizsgálás, nem jött létre időpont.",
    expiresInDays: -1,
  },
  {
    id: "job-b-1",
    companyId: COMPANY_B,
    title: "Klíma éves karbantartás",
    address: "Képzelt út 5., 9000 Győr",
    dayOffset: 0,
    startHour: 14,
    durationHours: 2,
    status: "scheduled",
    description: "Beltéri és kültéri egység tisztítása, fertőtlenítés.",
    instructions: [{ category: "access", text: "A kültéri egység a hátsó kapun át érhető el." }],
    participants: [
      { displayName: "Eszter", role: "customer", contact: "eszter@example.com" },
      { displayName: "N. Dávid", role: "worker", contact: null },
    ],
  },
  {
    id: "job-b-2",
    companyId: COMPANY_B,
    title: "Kazán hibaelhárítás",
    address: "Minta sétány 2., 8000 Székesfehérvár",
    dayOffset: 2,
    startHour: 9,
    durationHours: 3,
    status: "scheduled",
    description: "A kazán hibakódot jelez, nyomásvesztés gyanúja.",
    instructions: [{ category: "safety", text: "A kazánház ajtaját nyitva kell tartani munka közben." }],
    participants: [{ displayName: "Bence", role: "customer", contact: null }],
  },
  {
    id: "job-b-3",
    companyId: COMPANY_B,
    title: "Radiátor csere",
    address: "Példa utca 18., 9000 Győr",
    dayOffset: 5,
    startHour: 8,
    durationHours: 5,
    status: "scheduled",
    description: "Két radiátor cseréje a nappaliban.",
  },
];

export function createSeedTables(now: Date): MockTables {
  const nowIso = now.toISOString();
  const today = startOfDay(now);

  const tables: MockTables = {
    companies: [
      { id: COMPANY_A, name: "Demó Nyílászáró Szerviz", timezone: "Europe/Budapest", createdAt: nowIso },
      { id: COMPANY_B, name: "Minta Klíma és Fűtés", timezone: "Europe/Budapest", createdAt: nowIso },
    ],
    users: [
      { id: "user-a", companyId: COMPANY_A, displayName: "Demó Admin", role: "admin" },
      { id: "user-b", companyId: COMPANY_B, displayName: "Minta Admin", role: "admin" },
    ],
    jobs: [],
    instructions: [],
    participants: [],
    accessTokens: [],
    comments: [],
    attachments: [],
    events: [],
    notifications: [],
  };

  for (const seed of SEED_JOBS) {
    const start = setMinutes(setHours(addDays(today, seed.dayOffset), seed.startHour), 0);
    const end = setHours(start, seed.startHour + seed.durationHours);
    const createdAt = addDays(now, -14).toISOString();
    const base = { companyId: seed.companyId, jobId: seed.id };

    const job: Job = {
      id: seed.id,
      companyId: seed.companyId,
      title: seed.title,
      address: seed.address,
      plannedStart: start.toISOString(),
      plannedEnd: end.toISOString(),
      arrivalWindowStart: null,
      arrivalWindowEnd: null,
      description: seed.description,
      status: seed.status,
      expiresAt: seed.expiresInDays === undefined ? null : addDays(now, seed.expiresInDays).toISOString(),
      closedAt: seed.status === "closed" ? addDays(now, -8).toISOString() : null,
      createdBy: seed.companyId === COMPANY_A ? "user-a" : "user-b",
      createdAt,
      updatedAt: createdAt,
    };
    tables.jobs.push(job);

    seed.participants?.forEach((item, index) => {
      tables.participants.push({ ...base, ...item, id: `${seed.id}-participant-${index}`, createdAt });
    });

    const adminName = seed.companyId === COMPANY_A ? "Demó Admin" : "Minta Admin";

    seed.instructions?.forEach(({ addedBy, ...item }, index) => {
      const author = tables.participants.find(
        (candidate) => candidate.jobId === seed.id && candidate.displayName === addedBy,
      );
      tables.instructions.push({
        ...base,
        ...item,
        id: `${seed.id}-instruction-${index}`,
        addedByRole: author?.role ?? "admin",
        addedByName: author?.displayName ?? adminName,
        addedByParticipantId: author?.id ?? null,
        createdAt,
        updatedAt: null,
      });
    });

    seed.comments?.forEach((item, index) => {
      const participant = tables.participants.find(
        (candidate) => candidate.jobId === seed.id && candidate.displayName === item.author,
      );
      const comment: Comment = {
        ...base,
        id: `${seed.id}-comment-${index}`,
        authorRole: item.role,
        authorName: item.author,
        authorParticipantId: participant?.id ?? null,
        body: item.body,
        createdAt: new Date(now.getTime() - item.hoursAgo * 3_600_000).toISOString(),
      };
      tables.comments.push(comment);
    });

    if (seed.attachment) {
      const id = `${seed.id}-attachment`;
      const attachment: Attachment = {
        ...base,
        id,
        uploaderRole: "admin",
        uploaderName: "Demó Admin",
        storagePath: `${SEED_FILE_PREFIX}${id}`,
        fileName: seed.attachment,
        mimeType: "application/pdf",
        size: 900,
        createdAt,
      };
      tables.attachments.push(attachment);
    }

    const created: JobEvent = {
      ...base,
      id: `${seed.id}-event-created`,
      participantId: null,
      actorRole: "admin",
      actorName: adminName,
      createdAt,
      pendingUntil: null,
      data: { type: "job_created" },
    };
    tables.events.push(created);

    seed.signals?.forEach((signal, index) => {
      const participant = tables.participants.find(
        (candidate) => candidate.jobId === seed.id && candidate.displayName === signal.worker,
      );
      tables.events.push({
        ...base,
        id: `${seed.id}-signal-${index}`,
        participantId: participant?.id ?? null,
        actorRole: "worker",
        actorName: signal.worker,
        createdAt: new Date(now.getTime() - signal.hoursAgo * 3_600_000).toISOString(),
        pendingUntil: null,
        data: signal.data,
      });
    });
  }

  return tables;
}

/** Egyszerű, érvényes PDF a mintamellékletekhez. */
export function createSeedPdf(title: string): Blob {
  const text = title.replace(/[()\\]/g, "");
  const stream = `BT /F1 18 Tf 72 720 Td (${text}) Tj 0 -28 Td /F1 12 Tf (Fiktiv demo dokumentum) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) body += `${String(offset).padStart(10, "0")} 00000 n \n`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new Blob([body], { type: "application/pdf" });
}
