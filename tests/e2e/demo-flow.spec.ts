import { expect, test } from "@playwright/test";
import { addParticipant, COMPANY_B, confirmSignal, createJob, issueLink, signIn } from "./helpers";

const PDF = {
  name: "ajanlat.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n%%EOF\n"),
};

test("a teljes demófolyamat végigvihető", async ({ page, context }) => {
  // 1–3. Belépés, munkalap, tudnivalók és dokumentum
  await signIn(page);
  await createJob(page, "E2E ajtó beállítás");
  await expect(page.getByText("Kapukód: 4321")).toBeVisible();
  await page.getByLabel("Fájl csatolása").setInputFiles(PDF);
  await expect(page.getByTestId("attachments").getByText("ajanlat.pdf")).toBeVisible();

  // 4–5. Résztvevők és linkek
  await addParticipant(page, "Ügyfél Éva", "Ügyfél");
  await addParticipant(page, "Szakember Ádám", "Szakember");
  await addParticipant(page, "Szakember Béla", "Szakember");
  const customerUrl = await issueLink(page, "Ügyfél Éva");
  const workerUrl = await issueLink(page, "Szakember Ádám");
  await issueLink(page, "Szakember Béla");
  expect(customerUrl).not.toBe(workerUrl);

  // 6–7. Ügyfél nézet, komment megjelenik az adminnál is
  const customer = await context.newPage();
  await customer.goto(customerUrl);
  await expect(customer.getByTestId("viewer")).toContainText("Ügyfél Éva (Ügyfél)");
  await expect(customer.getByTestId("transparency-notice")).toBeVisible();
  await customer.getByRole("button", { name: "Értem" }).click();
  await expect(customer.getByText("Kapukód: 4321")).toBeVisible();
  await expect(customer.getByRole("button", { name: "Megérkeztem" })).toHaveCount(0);
  await customer.getByTestId("attachments").getByText("ajanlat.pdf").click();
  await expect(customer.getByRole("link", { name: "Letöltés" })).toBeVisible();
  await customer.getByRole("button", { name: "Bezárás" }).click();
  await customer.getByLabel("Komment").fill("A kapu nyitva lesz.");
  await customer.getByRole("button", { name: "Küldés" }).click();
  await expect(customer.getByTestId("feed").getByText("A kapu nyitva lesz.")).toBeVisible();
  await expect(page.getByTestId("feed").getByText("A kapu nyitva lesz.")).toBeVisible();

  // 8. Szakember késést jelez, mindenhol látszik
  const worker = await context.newPage();
  await worker.goto(workerUrl);
  await worker.getByRole("button", { name: "Értem" }).click();
  await worker.getByRole("button", { name: "Késem" }).click();
  await worker.getByRole("button", { name: "20 perc" }).click();
  await confirmSignal(worker);
  await expect(worker.getByTestId("progress-banner")).toContainText("Szakember Ádám 20 percet késik");
  await expect(customer.getByTestId("progress-banner")).toContainText("Várható érkezés");
  await expect(page.getByTestId("progress-banner")).toContainText("20 percet késik");
  await expect(page.getByTestId("notifications")).toContainText("Késést jeleztek");

  // 9. Lezárás: a nyitott és az új külső nézet is elutasít
  await page.getByRole("button", { name: "Lezárás" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Lezárás" }).click();
  await expect(page.getByTestId("archive-banner")).toBeVisible();
  await expect(page.getByLabel("Komment")).toHaveCount(0);

  await expect(customer.getByTestId("access-denied")).toHaveAttribute("data-reason", "closed");
  await expect(customer.getByText("Kapukód: 4321")).toHaveCount(0);
  await worker.goto(workerUrl);
  await expect(worker.getByTestId("access-denied")).toHaveAttribute("data-reason", "closed");

  await page.getByRole("link", { name: "Archívum" }).first().click();
  await expect(page.getByRole("link", { name: /E2E ajtó beállítás/ })).toBeVisible();
});

test("a linkvisszavonás és a lejárat megszünteti a külső hozzáférést", async ({ page, context }) => {
  await signIn(page);
  await createJob(page, "E2E hozzáférés");
  await addParticipant(page, "Vendég", "Ügyfél");
  await addParticipant(page, "Másik", "Ügyfél");
  await page
    .getByTestId("participant-row")
    .filter({ hasText: "Vendég" })
    .getByRole("button", { name: "Link létrehozása" })
    .click();
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Megnyitás mobilnézetben" }).click();
  const popup = await popupPromise;
  await expect(popup.getByTestId("viewer")).toContainText("Vendég");
  const revokedUrl = popup.url();
  await popup.close();
  await page.keyboard.press("Escape");
  const expiringUrl = await issueLink(page, "Másik");

  await page
    .getByTestId("participant-row")
    .filter({ hasText: "Vendég" })
    .getByRole("button", { name: "Visszavonás" })
    .click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Visszavonás" }).click();
  await expect(page.getByTestId("participant-row").filter({ hasText: "Vendég" })).toContainText("Visszavonva");

  const external = await context.newPage();
  await external.goto(revokedUrl);
  await expect(external.getByTestId("access-denied")).toHaveAttribute("data-reason", "revoked");
  await external.goto(expiringUrl);
  await expect(external.getByTestId("viewer")).toBeVisible();

  await page.getByRole("button", { name: /Lejárat szimulálása/ }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Lejárat szimulálása" }).click();
  await expect(page.getByTestId("archive-banner")).toBeVisible();
  await expect(external.getByTestId("access-denied")).toHaveAttribute("data-reason", "expired");

  await external.goto("/munkalap/nem-letezo-token");
  await expect(external.getByTestId("access-denied")).toHaveAttribute("data-reason", "unavailable");
});

test("a cégek adatai elkülönülnek, és a demó visszaállítható", async ({ page }) => {
  await signIn(page);
  await expect(page.getByTestId("job-row").filter({ hasText: "Redőny javítása" })).toBeVisible();
  await createJob(page, "E2E csak az első céghez");
  const jobUrl = page.url();

  await page.goto("/belepes");
  await signIn(page, COMPANY_B);
  await expect(page.getByTestId("job-row").filter({ hasText: "Klíma éves karbantartás" })).toBeVisible();
  await expect(page.getByText("Redőny javítása")).toHaveCount(0);
  await expect(page.getByText("E2E csak az első céghez")).toHaveCount(0);

  await page.goto(jobUrl);
  await expect(page.getByText("A munkalap nem található")).toBeVisible();

  await page.goto("/admin");
  await page.getByRole("button", { name: "Demóadatok visszaállítása" }).locator("visible=true").click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Visszaállítás" }).click();
  await expect(page.getByRole("heading", { name: "Bejelentkezés" })).toBeVisible();
  await signIn(page);
  await expect(page.getByText("E2E csak az első céghez")).toHaveCount(0);
});

test("szűrés, naptár, szerkesztés és oldalfrissítés", async ({ page }) => {
  await signIn(page);

  await page.getByLabel("Keresés").fill("redőny");
  await expect(page.getByTestId("job-row")).toHaveCount(1);
  await page.getByLabel("Keresés").fill("nincs ilyen munka");
  await expect(page.getByText("Nincs találat")).toBeVisible();
  await page.getByLabel("Keresés").fill("");
  await page.getByTestId("job-stats").getByRole("button", { name: /Vázlat/ }).click();
  await expect(page.getByTestId("job-row")).toHaveCount(1);
  await page.getByTestId("job-stats").getByRole("button", { name: /Vázlat/ }).click();
  await expect(page.locator("#job-status")).toHaveValue("");

  await page.getByTestId("job-row").filter({ hasText: "Redőny javítása" }).click();
  await page.getByRole("link", { name: "Szerkesztés" }).click();
  await page.getByLabel("Munka címe").fill("");
  await page.getByRole("button", { name: "Mentés" }).click();
  await expect(page.locator("#title-error")).toHaveText("Add meg a munka címét.");
  await page.getByLabel("Munka címe").fill("Redőny javítása módosítva");
  await page.getByRole("button", { name: "Mentés" }).click();
  await expect(page.getByRole("heading", { name: "Redőny javítása módosítva" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Redőny javítása módosítva" })).toBeVisible();

  await page.getByRole("link", { name: "Naptár" }).locator("visible=true").click();
  await expect(page.getByRole("heading", { name: "Naptár" })).toBeVisible();
  await page.getByRole("button", { name: "Hét" }).click();
  await expect(page.getByTestId("calendar-title")).toContainText("–");
  await page.getByRole("link", { name: /Ablakcsere/ }).locator("visible=true").first().click();
  await expect(page.getByRole("heading", { name: /Ablakcsere/ })).toBeVisible();
});

test("a szakember gombjai a munkafolyamatot követik, a munkát az admin zárja", async ({ page, context }) => {
  await signIn(page);
  await createJob(page, "E2E munkafolyamat");
  await addParticipant(page, "Első", "Szakember");
  await addParticipant(page, "Második", "Szakember");
  const firstUrl = await issueLink(page, "Első");
  const secondUrl = await issueLink(page, "Második");

  const first = await context.newPage();
  await first.goto(firstUrl);
  await first.getByRole("button", { name: "Értem" }).click();
  const tile = (name: string) => first.getByRole("button", { name, exact: true });

  await expect(tile("Úton vagyok")).toHaveAttribute("data-state", "next");
  await expect(tile("Elkészültem")).toBeDisabled();

  await tile("Úton vagyok").click();
  await confirmSignal(first);
  await expect(first.getByTestId("progress-banner")).toContainText("Első úton van");
  await expect(tile("Megérkeztem")).toHaveAttribute("data-state", "next");

  // Egyedi késés, érvénytelen és érvényes értékkel
  await tile("Késem").click();
  await expect(first.getByText("Mennyit késel?")).toBeVisible();
  await first.getByLabel("Egyedi késés percben").fill("900");
  await first.getByRole("button", { name: "Jelzem" }).click();
  await expect(first.getByText("Legfeljebb 600 perc lehet.")).toBeVisible();
  await first.getByLabel("Egyedi késés percben").fill("45");
  await first.getByRole("button", { name: "Jelzem" }).click();
  await confirmSignal(first);
  await expect(first.getByTestId("progress-banner")).toContainText("Első 45 percet késik");

  await tile("Megérkeztem").click();
  await confirmSignal(first);
  await expect(first.getByTestId("progress-banner")).toContainText("Első megérkezett");
  await expect(tile("Késem")).toBeDisabled();
  await tile("Elkészültem").click();
  await confirmSignal(first);
  await expect(first.getByTestId("progress-banner")).toContainText("Első befejezte a munkáját");

  // A másik szakember állapota független, a munkalap státusza nem változik
  const second = await context.newPage();
  await second.goto(secondUrl);
  await second.getByRole("button", { name: "Értem" }).click();
  await second.getByRole("button", { name: "Úton vagyok", exact: true }).click();
  await confirmSignal(second);
  await expect(page.getByTestId("progress-banner")).toContainText("Első befejezte a munkáját");
  await expect(page.getByTestId("progress-banner")).toContainText("Második úton van");
  await expect(page.getByTestId("job-status")).toHaveText("Ütemezett");
  await expect(page.getByTestId("all-finished")).toHaveCount(0);

  await second.getByRole("button", { name: "Megérkeztem", exact: true }).click();
  await confirmSignal(second);
  await second.getByRole("button", { name: "Elkészültem", exact: true }).click();
  await confirmSignal(second);
  await expect(page.getByTestId("all-finished")).toBeVisible();
  await expect(page.getByTestId("job-status")).toHaveText("Ütemezett");
  await first.reload();
  await expect(first.getByTestId("viewer")).toBeVisible();
});

test("az ügyfél és a szakember tudnivalót ad hozzá, a sajátját szerkesztheti", async ({ page, context }) => {
  await signIn(page);
  await createJob(page, "E2E tudnivalók");
  await addParticipant(page, "Kata", "Ügyfél");
  await addParticipant(page, "Ferenc", "Szakember");
  const customerUrl = await issueLink(page, "Kata");
  const workerUrl = await issueLink(page, "Ferenc");

  const customer = await context.newPage();
  await customer.goto(customerUrl);
  await customer.getByRole("button", { name: "Értem" }).click();
  await customer.getByRole("button", { name: "Tudnivaló hozzáadása" }).click();
  await customer.getByRole("button", { name: "Hozzáadás" }).click();
  await expect(customer.locator("#instruction-text-error")).toBeVisible();
  await customer.getByLabel("Kategória").selectOption({ label: "Kulcs" });
  await customer.getByLabel("Tudnivaló", { exact: true }).fill("A kulcs a postaládában lesz.");
  await customer.getByRole("button", { name: "Hozzáadás" }).click();
  await expect(customer.getByText("Kata (Ügyfél) adta hozzá")).toBeVisible();

  await expect(page.getByText("A kulcs a postaládában lesz.")).toBeVisible();
  await expect(page.getByTestId("notifications")).toContainText("Új helyszíni tudnivaló");
  await expect(page.getByTestId("notifications")).not.toContainText("postaládában");

  // Csak a saját tudnivaló szerkeszthető
  await expect(customer.getByRole("button", { name: "Tudnivaló szerkesztése" })).toHaveCount(1);
  await customer.getByRole("button", { name: "Tudnivaló szerkesztése" }).click();
  await customer.getByLabel("Tudnivaló", { exact: true }).fill("Mégsem leszek otthon, csengess a 8-ason.");
  await customer.getByRole("button", { name: "Mentés" }).click();
  await expect(customer.getByText("Mégsem leszek otthon, csengess a 8-ason.")).toBeVisible();
  await expect(customer.getByTestId("instructions")).toContainText("Módosítva:");
  await expect(page.getByText("Mégsem leszek otthon, csengess a 8-ason.")).toBeVisible();

  const worker = await context.newPage();
  await worker.goto(workerUrl);
  await worker.getByRole("button", { name: "Értem" }).click();
  await expect(worker.getByText("Mégsem leszek otthon, csengess a 8-ason.")).toBeVisible();
  await expect(worker.getByRole("button", { name: "Tudnivaló szerkesztése" })).toHaveCount(0);
  await worker.getByRole("button", { name: "Tudnivaló hozzáadása" }).click();
  await worker.getByLabel("Kategória").selectOption({ label: "Biztonság" });
  await worker.getByLabel("Tudnivaló", { exact: true }).fill("A főelzáró a pincében van.");
  await worker.getByRole("button", { name: "Hozzáadás" }).click();
  await expect(customer.getByText("Ferenc (Szakember) adta hozzá")).toBeVisible();
});

test("a szakember fotót küld, amit az ügyfél megnyithat", async ({ page, context }) => {
  await signIn(page);
  await createJob(page, "E2E fotó");
  await addParticipant(page, "Lili", "Ügyfél");
  await addParticipant(page, "Máté", "Szakember");
  const customerUrl = await issueLink(page, "Lili");
  const workerUrl = await issueLink(page, "Máté");

  const worker = await context.newPage();
  await worker.goto(workerUrl);
  await worker.getByLabel("Fájl csatolása").setInputFiles({
    name: "helyszin.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    ),
  });
  await expect(worker.getByTestId("attachments").getByText("helyszin.png")).toBeVisible();

  const customer = await context.newPage();
  await customer.goto(customerUrl);
  await customer.getByTestId("attachments").getByText("helyszin.png").click();
  const image = customer.getByRole("img", { name: "helyszin.png" });
  await expect(image).toBeVisible();
  expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(1);
});

test("a jelzés 10 másodpercig visszavonható, utána rögzül", async ({ page, context }) => {
  test.setTimeout(45_000);
  await signIn(page);
  await createJob(page, "E2E visszavonás");
  await addParticipant(page, "Vince", "Szakember");
  const url = await issueLink(page, "Vince");

  const worker = await context.newPage();
  await worker.goto(url);
  const onTheWay = worker.getByRole("button", { name: "Úton vagyok", exact: true });

  // Visszavonás: nincs nyoma a többieknél
  await onTheWay.click();
  await expect(worker.getByTestId("undo-bar")).toContainText("Vince úton van");
  await expect(worker.getByRole("button", { name: "Megérkeztem", exact: true })).toBeDisabled();
  await expect(page.getByTestId("progress-banner")).toHaveCount(0);
  await worker.getByRole("button", { name: "Visszavonás" }).click();
  await expect(worker.getByTestId("undo-bar")).toHaveCount(0);
  await expect(onTheWay).toHaveAttribute("data-state", "next");

  // Lejárat: a tény rögzül, és megy az értesítés
  await onTheWay.click();
  await expect(worker.getByTestId("undo-bar")).toBeVisible();
  await expect(page.getByTestId("notifications")).not.toContainText("Új jelzés");
  await expect(worker.getByTestId("undo-bar")).toHaveCount(0, { timeout: 14_000 });
  await expect(worker.getByTestId("progress-banner")).toContainText("Vince úton van");
  await expect(page.getByTestId("progress-banner")).toContainText("Vince úton van", { timeout: 6_000 });
  await expect(page.getByTestId("notifications")).toContainText("Új jelzés");
});

test("a lista alapból a következő 30 napot mutatja, a lemaradt munkákat külön", async ({ page }) => {
  await signIn(page);

  const from = await page.getByLabel("Ettől").inputValue();
  const to = await page.getByLabel("Eddig").inputValue();
  expect(from).not.toBe("");
  const days = (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000;
  expect(Math.round(days)).toBe(30);
  await expect(page.getByRole("button", { name: "30 nap" })).toHaveAttribute("aria-pressed", "true");

  await expect(page.getByTestId("attention-jobs")).toContainText("Szúnyogháló felszerelése");

  await page.getByRole("button", { name: "Ma", exact: true }).click();
  await expect(page.getByLabel("Eddig")).toHaveValue(from);
  await expect(page.getByTestId("job-row").filter({ hasText: "Redőny javítása" })).toHaveCount(0);

  await page.getByRole("button", { name: "7 nap" }).click();
  await expect(page.getByTestId("job-row").filter({ hasText: "Redőny javítása" })).toHaveCount(1);

  await page.getByRole("button", { name: "Teljes időszak" }).click();
  await expect(page.getByLabel("Ettől")).toHaveValue("");
  await expect(page.getByTestId("attention-jobs")).toHaveCount(0);
  await expect(page.getByTestId("job-row").filter({ hasText: "Szúnyogháló felszerelése" })).toHaveCount(1);
});

test("a státuszgombok a darabszámukat mutatják és szűrnek", async ({ page }) => {
  await signIn(page);
  const stats = page.getByTestId("job-stats");

  await expect(stats.getByRole("button", { name: /Ütemezett/ })).toContainText("2");
  await stats.getByRole("button", { name: /Ütemezett/ }).click();
  await expect(stats.getByRole("button", { name: /Ütemezett/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("job-row")).toHaveCount(2);

  await stats.getByRole("button", { name: /Folyamatban/ }).click();
  await expect(page.getByTestId("job-row")).toHaveCount(1);
  await expect(page.getByTestId("job-row")).toContainText("Ablakcsere");

  await stats.getByRole("button", { name: /Mai munka/ }).click();
  await expect(page.getByLabel("Ettől")).toHaveValue(await page.getByLabel("Eddig").inputValue());
  await expect(page.getByTestId("job-row").filter({ hasText: "Ablakcsere" })).toHaveCount(1);

  await expect(page.getByTestId("live-job")).toContainText("K. Gábor megérkezett");
  await expect(page.getByTestId("live-job")).toContainText("Tamás úton van");
});

test("a mobil állapotblokk a szakember és az ügyfél szemszögét mutatja", async ({ page, context }) => {
  await signIn(page);
  await createJob(page, "E2E állapotblokk");
  await addParticipant(page, "Ügyfél Ida", "Ügyfél");
  await addParticipant(page, "Szakember Ede", "Szakember");
  const customerUrl = await issueLink(page, "Ügyfél Ida");
  const workerUrl = await issueLink(page, "Szakember Ede");

  const worker = await context.newPage();
  await worker.goto(workerUrl);
  await expect(worker.getByTestId("live-title")).toContainText("Tervezett érkezés: 08:00");
  await worker.getByRole("button", { name: "Késem", exact: true }).click();
  await worker.getByRole("button", { name: "20 perc" }).click();
  await expect(worker.getByTestId("live-title")).toHaveText("Várható érkezés: 08:20");
  await expect(worker.getByText("Még visszavonhatod")).toBeVisible();
  await confirmSignal(worker);

  const customer = await context.newPage();
  await customer.goto(customerUrl);
  await expect(customer.getByTestId("live-title")).toHaveText("Szakember Ede 08:20-kor érkezik");
});

test("egyik oldal sem lóg ki vízszintesen", async ({ page, context }) => {
  const assertNoOverflow = async (target = page) => {
    await target.waitForLoadState("networkidle");
    const overflow = await target.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, target.url()).toBeLessThanOrEqual(0);
  };

  await page.goto("/belepes");
  await assertNoOverflow();
  await signIn(page);
  await assertNoOverflow();
  for (const path of [
    "/admin/munkak/uj",
    "/admin/naptar",
    "/admin/archivum",
    "/admin/ertesitesek",
    "/admin/munkak/job-a-1",
    "/admin/munkak/job-a-1/szerkesztes",
  ]) {
    await page.goto(path);
    await assertNoOverflow();
  }

  await page.goto("/admin/munkak/job-a-1");
  const url = await issueLink(page, "Tamás");
  const external = await context.newPage();
  await external.goto(url);
  await external.getByRole("button", { name: "Késem", exact: true }).click();
  await assertNoOverflow(external);
});
