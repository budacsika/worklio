import { describe, expect, it } from "vitest";
import { evaluateAccess, type AccessToken } from "@/domain/access";
import { isSharedEvent, type JobEvent, type WorkerSignalData } from "@/domain/activity";
import { canTransition, effectiveStatus, JOB_STATUSES, type Job } from "@/domain/job";
import {
  allowedSignals,
  allWorkersFinished,
  expectedArrivalAfterDelay,
  mostRelevantProgress,
  nextSignal,
  progressSummary,
  stepOf,
  workerProgress,
} from "@/domain/worker-progress";

const now = new Date("2026-11-10T12:00:00.000Z");

const job = {
  id: "j1",
  companyId: "c1",
  status: "scheduled",
  expiresAt: null,
} as Job;

const token: AccessToken = {
  id: "t1",
  companyId: "c1",
  jobId: "j1",
  participantId: "p1",
  tokenHash: "hash",
  expiresAt: null,
  revokedAt: null,
  createdAt: now.toISOString(),
};

describe("státuszátmenetek", () => {
  it("a végállapotokból nincs továbblépés", () => {
    for (const to of JOB_STATUSES) {
      expect(canTransition("closed", to)).toBe(false);
      expect(canTransition("expired", to)).toBe(false);
    }
  });

  it("kézzel nem lehet lezárt vagy lejárt állapotba lépni", () => {
    for (const from of JOB_STATUSES) {
      expect(canTransition(from, "closed")).toBe(false);
      expect(canTransition(from, "expired")).toBe(false);
    }
  });

  it("a lejárati idő után a tényleges állapot lejárt, a tárolttól függetlenül", () => {
    const past = { status: "in_progress", expiresAt: "2026-11-10T11:59:59.000Z" } as const;
    expect(effectiveStatus(past, now)).toBe("expired");
    expect(effectiveStatus({ status: "closed", expiresAt: past.expiresAt }, now)).toBe("closed");
  });
});

describe("hozzáférés-értékelés", () => {
  it("aktív tokennel és munkalappal enged", () => {
    expect(evaluateAccess(token, job, now)).toEqual({ allowed: true });
  });

  it.each([
    ["visszavont token", { ...token, revokedAt: now.toISOString() }, job, "revoked"],
    ["lezárt munka", token, { ...job, status: "closed" }, "closed"],
    ["vázlat", token, { ...job, status: "draft" }, "unavailable"],
    ["más munka tokenje", { ...token, jobId: "j2" }, job, "unavailable"],
    ["más cég tokenje", { ...token, companyId: "c2" }, job, "unavailable"],
    ["lejárt munka", token, { ...job, expiresAt: "2026-11-10T11:00:00.000Z" }, "expired"],
    ["lejárt token", { ...token, expiresAt: "2026-11-10T11:00:00.000Z" }, job, "expired"],
  ] as const)("elutasít: %s", (_name, testToken, testJob, reason) => {
    expect(evaluateAccess(testToken, testJob as Job, now)).toEqual({ allowed: false, reason });
  });
});

describe("szakember-haladás", () => {
  const workers = [
    { id: "w1", displayName: "Gábor", role: "worker" },
    { id: "w2", displayName: "Tamás", role: "worker" },
  ] as const;

  const signal = (participantId: string, createdAt: string, data: WorkerSignalData) =>
    ({ participantId, createdAt, data }) as JobEvent;

  it("szakemberenként külön követi az állapotot", () => {
    const [gabor, tamas] = workerProgress(workers, [
      signal("w1", "2026-11-10T08:00:00.000Z", { type: "on_the_way" }),
      signal("w2", "2026-11-10T08:10:00.000Z", {
        type: "delayed",
        delayMinutes: 20,
        expectedArrivalAt: "2026-11-10T09:20:00.000Z",
      }),
      signal("w1", "2026-11-10T08:30:00.000Z", { type: "arrived" }),
    ]);
    expect(gabor.stage).toBe("arrived");
    expect(tamas).toMatchObject({
      stage: "delayed",
      delayMinutes: 20,
      expectedArrivalAt: "2026-11-10T09:20:00.000Z",
    });
  });

  it("a megérkezés törli a késés adatait", () => {
    const [gabor] = workerProgress(workers, [
      signal("w1", "2026-11-10T08:00:00.000Z", { type: "delayed", delayMinutes: 10, expectedArrivalAt: null }),
      signal("w1", "2026-11-10T08:30:00.000Z", { type: "arrived" }),
    ]);
    expect(gabor).toMatchObject({ stage: "arrived", delayMinutes: null });
  });

  it("a gombok a munkafolyamatot követik", () => {
    expect(nextSignal("idle")).toBe("on_the_way");
    expect(nextSignal("delayed")).toBe("arrived");
    expect(nextSignal("arrived")).toBe("finished");
    expect(nextSignal("finished")).toBeNull();
    expect(allowedSignals("idle")).not.toContain("finished");
    expect(allowedSignals("arrived")).not.toContain("delayed");
  });

  it("a várható érkezés a tervezett időből, elmúlt idő esetén a mostból számol", () => {
    const job = { plannedStart: "2026-11-10T13:00:00.000Z", arrivalWindowStart: null };
    expect(expectedArrivalAfterDelay(job, 20, now)).toBe("2026-11-10T13:20:00.000Z");
    const late = { plannedStart: "2026-11-10T09:00:00.000Z", arrivalWindowStart: null };
    expect(expectedArrivalAfterDelay(late, 20, now)).toBe("2026-11-10T12:20:00.000Z");
  });

  it("a lista összegzése és a legfontosabb szakember a jelzésekből adódik", () => {
    const progress = workerProgress(workers, [
      signal("w1", "2026-11-10T08:00:00.000Z", { type: "arrived" }),
      signal("w2", "2026-11-10T08:10:00.000Z", { type: "delayed", delayMinutes: 20, expectedArrivalAt: null }),
    ]);
    expect(progressSummary(progress)).toBe("1 helyszínen, 1 késik");
    expect(mostRelevantProgress(progress)?.displayName).toBe("Tamás");
    expect(progressSummary(workerProgress(workers, []))).toBeNull();
    expect(mostRelevantProgress(workerProgress(workers, []))).toBeNull();
    expect(stepOf("delayed")).toBe(1);
    expect(stepOf("finished")).toBe(3);
  });

  it("a várakozó jelzés nem része a közös tartalomnak", () => {
    const event = { pendingUntil: "2026-11-10T12:00:10.000Z", data: { type: "arrived" } } as JobEvent;
    expect(isSharedEvent(event)).toBe(false);
    expect(isSharedEvent({ ...event, pendingUntil: null })).toBe(true);
  });

  it("akkor végzett mindenki, ha minden szakember befejezte", () => {
    const finished = (id: string) => signal(id, "2026-11-10T08:00:00.000Z", { type: "finished" });
    expect(allWorkersFinished(workerProgress(workers, [finished("w1")]))).toBe(false);
    expect(allWorkersFinished(workerProgress(workers, [finished("w1"), finished("w2")]))).toBe(true);
    expect(allWorkersFinished([])).toBe(false);
  });
});
