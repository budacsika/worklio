import { expect, test } from "@playwright/test";
import { addParticipant, COMPANY_B, createJob, issueLink, signIn } from "./helpers";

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
  await expect(worker.getByTestId("delay-banner")).toContainText("20 percet késem");
  await expect(customer.getByTestId("delay-banner")).toContainText("Szakember Ádám");
  await expect(page.getByTestId("delay-banner")).toContainText("20 percet késem");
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
  await page.getByLabel("Állapot").selectOption({ label: "Vázlat" });
  await expect(page.getByTestId("job-row")).toHaveCount(1);
  await page.getByLabel("Állapot").selectOption({ label: "Mind" });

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
