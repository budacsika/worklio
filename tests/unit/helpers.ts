import { type JobInput } from "@/application/schemas";
import { createMemoryFileStore } from "@/infrastructure/mock/file-stores";
import { createMockApi } from "@/infrastructure/mock/create-mock-api";
import { type StringStorage } from "@/infrastructure/mock/mock-db";

export const COMPANY_A = "company-demo-windows";
export const COMPANY_B = "company-demo-hvac";

function memoryStorage(): StringStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

export function createTestApi(start = new Date("2026-11-10T09:00:00.000Z")) {
  let current = start;
  const api = createMockApi({
    storage: memoryStorage(),
    files: createMemoryFileStore(),
    clock: { now: () => current },
  });
  return {
    api,
    advance(ms: number) {
      current = new Date(current.getTime() + ms);
    },
  };
}

export function jobInput(overrides: Partial<JobInput> = {}): JobInput {
  return {
    title: "Teszt munka",
    address: "Minta utca 1.",
    plannedStart: "2026-11-12T08:00:00.000Z",
    plannedEnd: "2026-11-12T10:00:00.000Z",
    arrivalWindowStart: null,
    arrivalWindowEnd: null,
    description: "Leírás",
    expiresAt: null,
    instructions: [{ category: "access", text: "Kapukód: 1234" }],
    ...overrides,
  };
}

type TestApi = ReturnType<typeof createTestApi>["api"];

/** Létrehoz egy munkát egy ügyféllel és egy szakemberrel, kiadott linkekkel. */
export async function createJobWithLinks(api: TestApi, input = jobInput()) {
  const jobId = await api.admin.createJob(input, { asDraft: false });
  await api.admin.addParticipant(jobId, { displayName: "Ügyfél", role: "customer", contact: null });
  await api.admin.addParticipant(jobId, { displayName: "Szakember", role: "worker", contact: "a@example.com" });
  const detail = await api.admin.getJob(jobId);
  const [customer, worker] = detail.adminParticipants;
  const customerLink = await api.admin.issueLink(customer.id);
  const workerLink = await api.admin.issueLink(worker.id);
  return {
    jobId,
    customerId: customer.id,
    workerId: worker.id,
    customerToken: customerLink.rawToken,
    workerToken: workerLink.rawToken,
  };
}
