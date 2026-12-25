import { expect, test } from "@playwright/test";
import { fillDraft } from "./rti-helpers";

// Runs only under playwright.prod.config.ts: the service worker caches
// nothing in development.

test("after one visit, drafting and the sections read work with no network", async ({
  page,
  context,
}) => {
  const h1 = page.getByRole("heading", { level: 1 });
  const exemption = "Exemption from disclosure of information";
  const csp: string[] = [];
  page.on("console", (m) => {
    if (/Content.Security.Policy/i.test(m.text())) csp.push(m.text());
  });

  await page.goto("/");
  // Installed (the app shell saved) and in control of this page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) =>
        navigator.serviceWorker.addEventListener("controllerchange", r),
      );
  });
  // Online, read two sections: one opened directly, one from a link.
  await page.goto("/act/s7(1)");
  await page.goto("/act");
  await page.getByRole("link", { name: exemption }).click();
  await expect(page).toHaveURL("/act/s8(1)");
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

  // Each section read works offline both on reload and from a link.
  await page.goto("/act/s7(1)");
  await expect(h1).toHaveText("7(1) Disposal of request");
  await expect(page.locator(".act-text")).toContainText("thirty days");
  await page.reload();
  await expect(page.locator(".act-text")).toContainText("thirty days");
  await page.goto("/act/s8(1)");
  await expect(h1).toHaveText(`8(1) ${exemption}`);
  await page.goto("/act");
  await page.getByRole("link", { name: "Disposal of request" }).click();
  await expect(page).toHaveURL("/act/s7(1)");
  await expect(h1).toHaveText("7(1) Disposal of request");

  // A section never opened, or any other page never saved, says so.
  for (const path of ["/act/s9", "/cases/not-saved/appeal"]) {
    await page.goto(path);
    await expect(h1).toHaveText("You are offline");
  }

  expect(csp).toEqual([]);
});
