import { expect, test } from "@playwright/test";
import { fillDraft } from "./rti-helpers";

// Runs only under playwright.prod.config.ts: the service worker caches
// nothing in development.

test("after one visit, drafting and the Act work with no network", async ({
  page,
  context,
}) => {
  const csp: string[] = [];
  page.on("console", (m) => {
    if (/Content.Security.Policy/i.test(m.text())) csp.push(m.text());
  });

  await page.goto("/");
  // Installed (every page saved) and in control of this page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) =>
        navigator.serviceWorker.addEventListener("controllerchange", r),
      );
  });
  await context.setOffline(true);

  await page.goto("/draft");
  const download = page.getByRole("button", { name: "Download PDF" });
  await expect(download).toBeEnabled(); // hydrated from the saved scripts
  await fillDraft(page);
  await expect(page.locator(".sheet")).toContainText("A. Applicant");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    download.click(),
  ]);
  expect(file.suggestedFilename()).toBe("rti-application.pdf");

  await page.goto("/act/s7(1)");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "7(1) Disposal of request",
  );
  await expect(page.locator(".act-text")).toContainText("thirty days");
  await page.reload();
  await expect(page.locator(".act-text")).toContainText("thirty days");

  // In-app links fetch route data, which is saved too.
  await page.goto("/act");
  await page
    .getByRole("link", { name: "Exemption from disclosure of information" })
    .click();
  await expect(page).toHaveURL("/act/s8(1)");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "8(1) Exemption from disclosure of information",
  );

  // A page that was never saved says so.
  await page.goto("/cases/not-saved/appeal");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "You are offline",
  );

  expect(csp).toEqual([]);
});
