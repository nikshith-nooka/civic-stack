import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

// Obviously fictional details; none of them may leave the browser.
const DETAILS = {
  "Full name": "A. Applicant",
  "Postal address": "1 Example Street\nTestville 000000",
  "Phone (optional)": "00000 11111",
  "Email (optional)": "applicant@example.invalid",
  Office: "Testville Example Office",
  "Ministry or department": "Ministry of Fictional Affairs",
  Subject: "Fictional road repair records",
  "Question 1": "Copies of the Testville work orders\nfor the year 2025.",
  "Question 2": "టెస్ట్‌విల్ రోడ్డు మరమ్మతు పనుల ప్రతులు",
};
const SECRETS = Object.values(DETAILS).flatMap((v) => v.split("\n"));

test("a full draft and its PDF never leave the device", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "rti", "RTI app only");
  const requests: { method: string; url: string; body: string }[] = [];
  page.on("request", (r) =>
    requests.push({
      method: r.method(),
      url: r.url(),
      body: r.postData() ?? "",
    }),
  );

  await page.goto("/draft");
  const download = page.getByRole("button", { name: "Download PDF" });
  await expect(download).toBeEnabled(); // hydrated, draft opened
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("button", { name: "Add a question" }).click();
  for (const [label, value] of Object.entries(DETAILS))
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel("Subject").press("Enter"); // a stray submit sends nothing
  const preview = page.locator(".sheet");
  await expect(preview).toContainText("A. Applicant");
  const items = preview.locator(".sheet__list li");
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText(
    "Copies of the Testville work orders",
  );

  const [file] = await Promise.all([
    page.waitForEvent("download"),
    download.click(),
  ]);
  expect(file.suggestedFilename()).toBe("rti-application.pdf");
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  const pdf = await PDFDocument.load(bytes);
  expect(pdf.getPageCount()).toBeGreaterThanOrEqual(1);

  // Saved on the device: a reload brings the draft back from IndexedDB.
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("A. Applicant");
  await expect(page.getByLabel("Question 2")).toHaveValue(
    DETAILS["Question 2"],
  );

  // Filed, deadline, first appeal and its PDF: still nothing leaves.
  await page.getByRole("link", { name: "My applications" }).first().click();
  await page.getByRole("button", { name: "Mark as filed" }).first().click();
  await page.getByLabel("Date you sent it").fill("2026-12-01");
  await page.getByRole("button", { name: "Save as filed" }).click();
  await expect(page.locator(".calendar__day")).toHaveText("31");
  await page.getByLabel("Date of the reply").fill("2026-12-20");
  await page.getByRole("button", { name: "Save reply date" }).click();
  await page.getByRole("link", { name: "Write first appeal" }).click();
  await page.getByLabel("The reply left out what I asked for").check();
  await page
    .getByLabel("In your own words (optional)")
    .fill("Copies of the Testville work orders were not given.");
  await expect(page.locator(".sheet")).toContainText("A. Applicant");
  const [appeal] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download PDF" }).click(),
  ]);
  expect(appeal.suggestedFilename()).toBe("rti-first-appeal.pdf");
  await page.reload();
  await expect(page.getByLabel("In your own words (optional)")).toHaveValue(
    "Copies of the Testville work orders were not given.",
  );

  expect(requests.some((r) => /\/fonts\/.+\.woff$/.test(r.url))).toBe(true);
  for (const r of requests) {
    expect(r.method, r.url).not.toBe("POST");
    const url = decodeURIComponent(r.url.replace(/\+/g, " "));
    for (const s of SECRETS) {
      expect(url, `${s} in ${r.url}`).not.toContain(s);
      expect(r.body, `${s} in body of ${r.url}`).not.toContain(s);
    }
  }
  console.log(
    `${requests.length} requests, none with the applicant's details:\n` +
      [
        ...new Set(
          requests.map((r) => `${r.method} ${new URL(r.url).pathname}`),
        ),
      ]
        .filter((p) => !p.includes("/node_modules/") && !p.includes("/app/"))
        .join("\n"),
  );
});
