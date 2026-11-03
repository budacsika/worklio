import { describe, expect, it } from "vitest";
import { evaluateAccess, type AccessToken } from "@/domain/access";
import { latestDelay, type JobEvent } from "@/domain/activity";
import { canTransition, effectiveStatus, JOB_STATUSES, type Job } from "@/domain/job";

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

describe("késésjelzés", () => {
  const event = (kind: "delayed" | "arrived", createdAt: string) =>
    ({ createdAt, data: { type: "quick_status", kind, delayMinutes: 20 } }) as JobEvent;

  it("a megérkezés megszünteti a kiemelt késést", () => {
    const delayed = event("delayed", "2026-11-10T08:00:00.000Z");
    expect(latestDelay([delayed])).toBe(delayed);
    expect(latestDelay([delayed, event("arrived", "2026-11-10T08:30:00.000Z")])).toBeNull();
  });
});
