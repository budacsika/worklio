import { beforeEach, describe, expect, it } from "vitest";
import { COMPANY_A, createJobWithLinks, createTestApi, jobInput } from "./helpers";

const pdf = () => new File(["%PDF-1.4"], "terv.pdf", { type: "application/pdf" });

describe("külső hozzáférés", () => {
  let test: ReturnType<typeof createTestApi>;
  let api: ReturnType<typeof createTestApi>["api"];

  beforeEach(async () => {
    test = createTestApi();
    api = test.api;
    await api.auth.signIn(COMPANY_A);
  });

  it("a token 256 bites, és csak a lenyomata tárolódik", async () => {
    const { jobId, customerToken } = await createJobWithLinks(api);
    expect(customerToken.length).toBeGreaterThanOrEqual(43);
    const stored = await api.deps.accessTokens.listByJob(COMPANY_A, jobId);
    expect(JSON.stringify(stored)).not.toContain(customerToken);
    expect(JSON.stringify(api.db.read())).not.toContain(customerToken);
  });

  it("ismeretlen token elutasítva, adat nélkül", async () => {
    await expect(api.external.openSheet("nincs-ilyen")).rejects.toMatchObject({ reason: "unavailable" });
  });

  it("minden résztvevő ugyanazt a közös tartalmat látja", async () => {
    const { jobId, customerToken, workerToken } = await createJobWithLinks(api);
    await api.external.addComment(customerToken, "Ügyfél üzenete");
    await api.admin.addComment(jobId, "Admin üzenete");
    await api.external.addAttachment(workerToken, pdf());

    const { me: _customer, ...customerView } = await api.external.openSheet(customerToken);
    const { me: _worker, ...workerView } = await api.external.openSheet(workerToken);
    const admin = await api.admin.getJob(jobId);

    expect(customerView).toEqual(workerView);
    expect(admin.feed).toEqual(customerView.feed);
    expect(admin.attachments).toEqual(customerView.attachments);
  });

  it("a közös nézetben nincs kapcsolati adat és linkesemény", async () => {
    const { customerToken } = await createJobWithLinks(api);
    const text = JSON.stringify(await api.external.openSheet(customerToken));
    expect(text).not.toContain("a@example.com");
    expect(text).not.toContain("link_issued");
    expect(text).not.toContain("tokenHash");
  });

  it("a szerzőt a token határozza meg", async () => {
    const { jobId, workerToken } = await createJobWithLinks(api);
    await api.external.addComment(workerToken, "Szia");
    const { feed } = await api.admin.getJob(jobId);
    const comment = feed.find((item) => item.kind === "comment");
    expect(comment).toMatchObject({ comment: { authorName: "Szakember", authorRole: "worker" } });
  });

  it("a visszavont link azonnal megszűnik, a másik él", async () => {
    const { customerId, customerToken, workerToken } = await createJobWithLinks(api);
    await api.admin.revokeLink(customerId);
    await expect(api.external.openSheet(customerToken)).rejects.toMatchObject({ reason: "revoked" });
    await expect(api.external.addComment(customerToken, "x")).rejects.toMatchObject({ reason: "revoked" });
    await expect(api.external.openSheet(workerToken)).resolves.toBeTruthy();
  });

  it("linkcserénél a régi token megszűnik", async () => {
    const { customerId, customerToken } = await createJobWithLinks(api);
    const replacement = await api.admin.issueLink(customerId);
    await expect(api.external.openSheet(customerToken)).rejects.toMatchObject({ reason: "revoked" });
    await expect(api.external.openSheet(replacement.rawToken)).resolves.toBeTruthy();
  });

  it("lezárás után nincs olvasás, komment, feltöltés és letöltés", async () => {
    const { jobId, customerToken } = await createJobWithLinks(api);
    await api.external.addAttachment(customerToken, pdf());
    const [attachment] = (await api.admin.getJob(jobId)).attachments;

    await api.admin.closeJob(jobId);

    const denied = { reason: "closed" };
    await expect(api.external.openSheet(customerToken)).rejects.toMatchObject(denied);
    await expect(api.external.addComment(customerToken, "x")).rejects.toMatchObject(denied);
    await expect(api.external.addAttachment(customerToken, pdf())).rejects.toMatchObject(denied);
    await expect(api.external.getAttachmentFile(customerToken, attachment.id)).rejects.toMatchObject(denied);
  });

  it("a lezárt munkalap az adminnak olvasható marad, de nem írható", async () => {
    const { jobId } = await createJobWithLinks(api);
    await api.admin.closeJob(jobId);
    const detail = await api.admin.getJob(jobId);
    expect(detail.readOnly).toBe(true);
    await expect(api.admin.addComment(jobId, "x")).rejects.toMatchObject({ code: "conflict" });
    await expect(api.admin.updateJob(jobId, jobInput())).rejects.toMatchObject({ code: "conflict" });
    await expect(api.admin.changeStatus(jobId, "in_progress")).rejects.toMatchObject({ code: "conflict" });
  });

  it("a lejárat háttérfeladat nélkül, a következő kérésnél érvényesül", async () => {
    const { jobId, customerToken } = await createJobWithLinks(
      api,
      jobInput({ expiresAt: "2026-11-10T10:00:00.000Z" }),
    );
    await expect(api.external.openSheet(customerToken)).resolves.toBeTruthy();

    test.advance(60 * 60 * 1000);

    await expect(api.external.openSheet(customerToken)).rejects.toMatchObject({ reason: "expired" });
    const detail = await api.admin.getJob(jobId);
    expect(detail.job.status).toBe("expired");
    expect(detail.readOnly).toBe(true);
  });

  it("vázlat nem nyitható meg külső linkkel, közzététel után igen", async () => {
    const jobId = await api.admin.createJob(jobInput(), { asDraft: true });
    await api.admin.addParticipant(jobId, { displayName: "Ügyfél", role: "customer", contact: null });
    const [participant] = (await api.admin.getJob(jobId)).adminParticipants;
    const link = await api.admin.issueLink(participant.id);

    await expect(api.external.openSheet(link.rawToken)).rejects.toMatchObject({ reason: "unavailable" });
    await api.admin.changeStatus(jobId, "scheduled");
    await expect(api.external.openSheet(link.rawToken)).resolves.toBeTruthy();
  });

  it("más munka csatolmánya a linkkel nem tölthető le", async () => {
    const first = await createJobWithLinks(api);
    const second = await createJobWithLinks(api);
    await api.external.addAttachment(second.customerToken, pdf());
    const [foreign] = (await api.admin.getJob(second.jobId)).attachments;
    await expect(api.external.getAttachmentFile(first.customerToken, foreign.id)).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("gyors jelzést csak a munkát végző küldhet", async () => {
    const { customerToken } = await createJobWithLinks(api);
    await expect(
      api.external.sendWorkerSignal(customerToken, { signal: "on_the_way", delayMinutes: null }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("a késés esemény percet, résztvevőt és várható érkezést tárol, az időpontot nem írja át", async () => {
    const { jobId, workerId, workerToken } = await createJobWithLinks(api);
    const before = (await api.admin.getJob(jobId)).job;
    await api.external.sendWorkerSignal(workerToken, { signal: "delayed", delayMinutes: 25 });

    const detail = await api.admin.getJob(jobId);
    expect(detail.job.plannedStart).toBe(before.plannedStart);
    expect(detail.job.status).toBe(before.status);
    expect(detail.progress).toEqual([
      expect.objectContaining({
        participantId: workerId,
        stage: "delayed",
        delayMinutes: 25,
        expectedArrivalAt: "2026-11-12T08:25:00.000Z",
      }),
    ]);
    const event = detail.adminEvents.find((item) => item.data.type === "delayed");
    expect(event).toMatchObject({ participantId: workerId, actorRole: "worker" });
    expect(detail.notifications.some((item) => item.type === "delay")).toBe(true);
  });

  it("a jelzés percek nélkül vagy hibás értékkel nem fogadható el", async () => {
    const { workerToken } = await createJobWithLinks(api);
    await expect(
      api.external.sendWorkerSignal(workerToken, { signal: "delayed", delayMinutes: null }),
    ).rejects.toMatchObject({ code: "validation" });
    await expect(
      api.external.sendWorkerSignal(workerToken, { signal: "delayed", delayMinutes: 601 }),
    ).rejects.toMatchObject({ code: "validation" });
  });

  it("az Elkészültem nem zárja le a munkát, több szakember külön követhető", async () => {
    const { jobId, workerToken } = await createJobWithLinks(api);
    await api.admin.addParticipant(jobId, { displayName: "Második", role: "worker", contact: null });
    const second = (await api.admin.getJob(jobId)).adminParticipants.find((item) => item.displayName === "Második");
    const secondLink = await api.admin.issueLink(second!.id);

    await api.external.sendWorkerSignal(workerToken, { signal: "arrived", delayMinutes: null });
    await api.external.sendWorkerSignal(workerToken, { signal: "finished", delayMinutes: null });
    await api.external.sendWorkerSignal(secondLink.rawToken, { signal: "on_the_way", delayMinutes: null });

    const detail = await api.admin.getJob(jobId);
    expect(detail.job.status).toBe("scheduled");
    expect(detail.readOnly).toBe(false);
    expect(detail.progress.map((item) => item.stage)).toEqual(["finished", "on_the_way"]);
    await expect(api.external.openSheet(workerToken)).resolves.toBeTruthy();
  });

  it("a munkafolyamattal ellentétes jelzés elutasítva", async () => {
    const { workerToken } = await createJobWithLinks(api);
    await expect(
      api.external.sendWorkerSignal(workerToken, { signal: "finished", delayMinutes: null }),
    ).rejects.toMatchObject({ code: "conflict" });
    await api.external.sendWorkerSignal(workerToken, { signal: "arrived", delayMinutes: null });
    await expect(
      api.external.sendWorkerSignal(workerToken, { signal: "delayed", delayMinutes: 10 }),
    ).rejects.toMatchObject({ code: "conflict" });
  });

  it("az ügyfél felvehet helyszíni tudnivalót, ami mindenkinek látszik", async () => {
    const { jobId, customerToken, workerToken } = await createJobWithLinks(api);
    await api.external.addInstruction(customerToken, { category: "keys", text: "Kulcs a lábtörlő alatt" });

    const worker = await api.external.openSheet(workerToken);
    const added = worker.instructions.find((item) => item.category === "keys");
    expect(added).toMatchObject({ text: "Kulcs a lábtörlő alatt", addedByRole: "customer", addedByName: "Ügyfél" });

    const detail = await api.admin.getJob(jobId);
    expect(detail.instructions).toHaveLength(2);
    expect(JSON.stringify(detail.notifications)).not.toContain("lábtörlő");
    expect(JSON.stringify(detail.feed)).not.toContain("lábtörlő");
  });

  it("szakember nem vehet fel tudnivalót, lezárt munkára senki", async () => {
    const { jobId, customerToken, workerToken } = await createJobWithLinks(api);
    const input = { category: "other", text: "x" } as const;
    await expect(api.external.addInstruction(workerToken, input)).rejects.toMatchObject({ code: "forbidden" });
    await api.admin.closeJob(jobId);
    await expect(api.external.addInstruction(customerToken, input)).rejects.toMatchObject({ reason: "closed" });
    await expect(api.admin.addInstruction(jobId, input)).rejects.toMatchObject({ code: "conflict" });
  });

  it("admin szerkesztéskor az ügyfél tudnivalója megőrzi a szerzőjét", async () => {
    const { jobId, customerToken } = await createJobWithLinks(api);
    await api.external.addInstruction(customerToken, { category: "keys", text: "Kulcs" });
    const { instructions } = await api.admin.getJob(jobId);

    await api.admin.updateJob(
      jobId,
      jobInput({
        instructions: instructions.map(({ id, category, text }) => ({ id, category, text: `${text} frissítve` })),
      }),
    );

    const updated = (await api.admin.getJob(jobId)).instructions;
    expect(updated.find((item) => item.category === "keys")).toMatchObject({
      addedByName: "Ügyfél",
      text: "Kulcs frissítve",
    });
  });

  it("az értesítés szimulált, és nem tartalmaz érzékeny adatot", async () => {
    const { jobId, customerToken } = await createJobWithLinks(api);
    await api.external.addComment(customerToken, "A kapukód 1234");
    const { notifications } = await api.admin.getJob(jobId);
    expect(notifications.length).toBeGreaterThan(0);
    expect(notifications.every((item) => item.status !== ("sent" as string))).toBe(true);
    expect(JSON.stringify(notifications)).not.toContain("1234");
    expect(notifications.some((item) => item.status === "no_contact")).toBe(true);
  });
});

describe("bemenetellenőrzés", () => {
  it("elutasítja a hibás adatokat", async () => {
    const { api } = createTestApi();
    await api.auth.signIn(COMPANY_A);

    await expect(api.admin.createJob(jobInput({ title: "  " }), { asDraft: false })).rejects.toMatchObject({
      code: "validation",
      fieldErrors: { title: expect.any(String) },
    });
    await expect(
      api.admin.createJob(jobInput({ plannedEnd: "2026-11-12T07:00:00.000Z" }), { asDraft: false }),
    ).rejects.toMatchObject({ fieldErrors: { plannedEnd: expect.any(String) } });
    await expect(
      api.admin.createJob(jobInput({ expiresAt: "2026-11-01T07:00:00.000Z" }), { asDraft: false }),
    ).rejects.toMatchObject({ fieldErrors: { expiresAt: expect.any(String) } });
  });

  it("csak engedélyezett és megfelelő méretű fájlt fogad", async () => {
    const { api } = createTestApi();
    await api.auth.signIn(COMPANY_A);
    const { customerToken } = await createJobWithLinks(api);
    const exe = new File(["x"], "virus.exe", { type: "application/x-msdownload" });
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "nagy.pdf", { type: "application/pdf" });
    await expect(api.external.addAttachment(customerToken, exe)).rejects.toMatchObject({ code: "validation" });
    await expect(api.external.addAttachment(customerToken, big)).rejects.toMatchObject({ code: "validation" });
  });
});

describe("demó visszaállítás", () => {
  it("törli a változásokat és a munkamenetet", async () => {
    const { api } = createTestApi();
    await api.auth.signIn(COMPANY_A);
    await createJobWithLinks(api);
    await api.resetDemo();
    expect(await api.auth.current()).toBeNull();
    await api.auth.signIn(COMPANY_A);
    const jobs = await api.admin.listJobs({ scope: "all" });
    expect(jobs.some((job) => job.title === "Teszt munka")).toBe(false);
  });
});
