import { beforeEach, describe, expect, it } from "vitest";
import { COMPANY_A, COMPANY_B, createJobWithLinks, createTestApi } from "./helpers";

describe("cégek elkülönítése", () => {
  let api: ReturnType<typeof createTestApi>["api"];

  beforeEach(async () => {
    api = createTestApi().api;
    await api.auth.signIn(COMPANY_A);
  });

  it("a lista csak a saját cég munkáit adja", async () => {
    const jobs = await api.admin.listJobs({ scope: "all" });
    expect(jobs.length).toBeGreaterThan(0);
    expect(jobs.every((job) => job.companyId === COMPANY_A)).toBe(true);
  });

  it("más cég munkalapja nem olvasható és nem írható", async () => {
    await api.auth.signIn(COMPANY_B);
    const foreignJobId = (await api.admin.listJobs({ scope: "all" }))[0].id;

    await api.auth.signIn(COMPANY_A);
    await expect(api.admin.getJob(foreignJobId)).rejects.toMatchObject({ code: "not_found" });
    await expect(api.admin.addComment(foreignJobId, "x")).rejects.toMatchObject({ code: "not_found" });
    await expect(api.admin.closeJob(foreignJobId)).rejects.toMatchObject({ code: "not_found" });
  });

  it("más cég résztvevőjéhez nem adható ki link", async () => {
    const { workerId } = await createJobWithLinks(api);
    await api.auth.signIn(COMPANY_B);
    await expect(api.admin.issueLink(workerId)).rejects.toMatchObject({ code: "not_found" });
    await expect(api.admin.revokeLink(workerId)).rejects.toMatchObject({ code: "not_found" });
  });

  it("más cég munkájára nem kerülhet rekord az adattár szintjén sem", async () => {
    await expect(
      api.deps.comments.insert({
        id: "x",
        companyId: COMPANY_B,
        jobId: "job-a-1",
        authorRole: "admin",
        authorName: "X",
        authorParticipantId: null,
        body: "x",
        createdAt: new Date().toISOString(),
      }),
    ).rejects.toThrow("Adatintegritási hiba");
  });

  it("munkamenet nélkül nincs admin művelet", async () => {
    await api.auth.signOut();
    await expect(api.admin.listJobs({ scope: "all" })).rejects.toMatchObject({ code: "unauthenticated" });
  });

  it("a keresés és a szűrés a saját cégen belül működik", async () => {
    const found = await api.admin.listJobs({ scope: "all", search: "redőny" });
    expect(found.map((job) => job.id)).toEqual(["job-a-2"]);
    const none = await api.admin.listJobs({ scope: "all", search: "klíma" });
    expect(none).toEqual([]);
  });

  it("a lista a szakemberek haladását is adja, de a várakozó jelzést nem", async () => {
    const { jobId, workerToken } = await createJobWithLinks(api);
    await api.external.sendWorkerSignal(workerToken, { signal: "on_the_way", delayMinutes: null });
    const pending = (await api.admin.listJobs({ scope: "all" })).find((job) => job.id === jobId);
    expect(pending?.progress[0].stage).toBe("idle");

    const seeded = (await api.admin.listJobs({ scope: "all" })).find((job) => job.id === "job-a-1");
    expect(seeded?.progress.map((item) => item.stage)).toEqual(["arrived", "on_the_way"]);
  });

  it("az archívumban csak lezárt és lejárt munka van", async () => {
    const archived = await api.admin.listJobs({ scope: "archive" });
    expect(archived.map((job) => job.status).sort()).toEqual(["closed", "expired"]);
    const active = await api.admin.listJobs({ scope: "active" });
    expect(active.some((job) => job.status === "closed" || job.status === "expired")).toBe(false);
  });
});
