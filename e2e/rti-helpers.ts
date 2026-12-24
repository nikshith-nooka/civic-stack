// Shared by the RTI e2e specs: a draft and a filed case, in English.
import { expect, type Page } from "@playwright/test";

export const PROBLEM = "My EPF withdrawal has been pending since March";
export const OFFICE = "Employees Provident Fund Organisation";

/** Fills a complete draft on /draft. */
export async function fillDraft(page: Page) {
  await page.getByLabel("Full name").fill("A. Applicant");
  await page.getByLabel("Postal address").fill("1 Example Street\nTestville");
  await page
    .getByLabel("Subject", { exact: true })
    .fill("Status of my EPF withdrawal claim");
  await page
    .getByLabel("Question 1")
    .fill("Copies of the file notings on my claim since 1 March 2026.");
}

/** Opens a new draft for OFFICE once the page can take input. */
export async function openDraft(page: Page) {
  await page.goto(`/draft?authority=${encodeURIComponent(OFFICE)}`);
  await expect(page).toHaveURL(/\/draft\?id=/);
  await expect(
    page.getByRole("button", { name: "Download PDF" }),
  ).toBeEnabled();
}

/** A draft for OFFICE, filed on 1 December 2026 through the PIO; returns its page path. */
export async function seedFiledCase(page: Page): Promise<string> {
  await openDraft(page);
  await fillDraft(page);
  await page.getByRole("link", { name: "My applications" }).first().click();
  await page.getByRole("button", { name: "Mark as filed" }).first().click();
  await page.getByLabel("Date you sent it").fill("2026-12-01");
  await page.getByRole("button", { name: "Save as filed" }).click();
  await expect(page).toHaveURL(/\/cases\/[0-9a-f-]+$/);
  await expect(page.locator(".calendar__day")).toHaveText("31");
  return new URL(page.url()).pathname;
}
