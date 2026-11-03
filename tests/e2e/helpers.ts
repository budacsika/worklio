import { expect, type Page } from "@playwright/test";

export const COMPANY_A = "Demó Nyílászáró Szerviz";
export const COMPANY_B = "Minta Klíma és Fűtés";

export async function signIn(page: Page, company = COMPANY_A) {
  await page.goto("/belepes");
  await page.getByRole("button", { name: new RegExp(company) }).click();
  await expect(page.getByRole("heading", { name: "Munkalapok" })).toBeVisible();
}

export async function createJob(page: Page, title: string) {
  await page.getByRole("link", { name: "Új munkalap" }).click();
  await page.getByLabel("Munka címe").fill(title);
  await page.getByLabel("Helyszín").fill("Teszt utca 1., 1111 Budapest");
  await page.getByLabel("Leírás").fill("Ajtó beállítása a teszthez.");
  await page.getByRole("button", { name: "Tudnivaló hozzáadása" }).click();
  await page.getByLabel("1. tudnivaló szövege").fill("Kapukód: 4321");
  await page.getByRole("button", { name: "Munkalap létrehozása" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

export async function addParticipant(page: Page, name: string, role: "Ügyfél" | "Szakember") {
  await page.getByLabel("Megjelenített név").fill(name);
  await page.getByLabel("Szerep").selectOption({ label: role });
  await page.getByRole("button", { name: "Résztvevő hozzáadása" }).click();
  await expect(page.getByTestId("participant-row").filter({ hasText: name })).toBeVisible();
}

/** Linket ad ki, és visszaadja a linket a párbeszédablakból. */
export async function issueLink(page: Page, name: string): Promise<string> {
  await page
    .getByTestId("participant-row")
    .filter({ hasText: name })
    .getByRole("button", { name: "Link létrehozása" })
    .click();
  const input = page.getByTestId("issued-link");
  await expect(input).toHaveValue(/\/munkalap\//);
  await page.getByRole("button", { name: "Link másolása" }).click();
  await expect(page.getByRole("button", { name: "Kimásolva" })).toBeVisible();
  const url = await input.inputValue();
  await page.keyboard.press("Escape");
  await expect(input).toBeHidden();
  return url;
}

/** A szakember jelzését a visszavonási idő kivárása nélkül rögzíti. */
export async function confirmSignal(page: Page) {
  await page.getByRole("button", { name: "Küldés most" }).click();
  await expect(page.getByTestId("undo-bar")).toHaveCount(0);
}
