import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// RTI Saathi pages: the whole flow, the pages without JavaScript, headers,
// and axe at 390/1280 in light and dark. SCREENSHOTS=1 also writes
// docs/screenshots/rti/<page>-<width>-<scheme>.png.

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "rti", "RTI app only");
});

const PROBLEM = "My EPF withdrawal has been pending since March";
const OFFICE = "Employees Provident Fund Organisation";

/** Fills a complete draft on /draft. */
async function fillDraft(page: Page) {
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
async function openDraft(page: Page) {
  await page.goto(`/draft?authority=${encodeURIComponent(OFFICE)}`);
  await expect(page).toHaveURL(/\/draft\?id=/);
  await expect(
    page.getByRole("button", { name: "Download PDF" }),
  ).toBeEnabled();
}

/** A draft for OFFICE, filed on 1 December 2026 through the PIO; returns its page path. */
async function seedFiledCase(page: Page): Promise<string> {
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

async function pdfFrom(page: Page, name: string) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download PDF" }).click(),
  ]);
  expect(file.suggestedFilename()).toBe(name);
  const bytes = await readFile((await file.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
}

test("problem → office → draft → stamp → PDF → filed → deadline → appeal", async ({
  page,
}) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });

  await page.goto("/");
  await page.getByLabel("Describe the problem in your own words").fill(PROBLEM);
  await page.getByRole("button", { name: "Find the office" }).click();
  await expect(page.getByRole("heading", { name: OFFICE })).toBeVisible();
  await expect(page.getByText("Source: RTI Online")).toBeVisible();
  await page.getByRole("link", { name: "Write my application" }).click();

  await expect(page).toHaveURL(/\/draft\?id=/);
  await expect(
    page.getByRole("button", { name: "Download PDF" }),
  ).toBeEnabled();
  const sheet = page.locator(".sheet");
  await expect(sheet).toContainText(OFFICE);
  await expect(page.locator(".stamp")).toHaveCount(0);

  // A "why" question gets a note right next to it, and no stamp.
  await fillDraft(page);
  await page.getByLabel("Question 1").fill("Why is my claim pending?");
  await expect(page.locator(".note")).toContainText('asks "why"');
  await expect(page.locator(".stamp")).toHaveCount(0);
  await page
    .getByLabel("Question 1")
    .fill("Copies of the file notings on my claim since 1 March 2026.");

  // The part of the sheet being answered is highlighted.
  await expect(
    sheet.locator('.sheet__part[data-active="true"]').first(),
  ).toContainText("Subject:");
  const stamp = page.locator(".stamp");
  await expect(stamp).toHaveText("Ready to file");
  await expect(stamp).toHaveAttribute("data-press", "true");
  await pdfFrom(page, "rti-application.pdf");

  // Reloading a complete draft shows the stamp without the press.
  await page.reload();
  await expect(page.locator(".stamp")).toHaveAttribute("data-press", "false");

  await page.getByRole("link", { name: "My applications" }).first().click();
  await page.getByRole("button", { name: "Mark as filed" }).click();
  await page.getByLabel("Date you sent it").fill("2026-12-01");
  await page.getByLabel("How you filed it").selectOption("pio");
  await page.getByRole("button", { name: "Save as filed" }).click();

  // Filed 1 December: day 1 is 2 December, day 30 is 31 December.
  await expect(page).toHaveURL(/\/cases\/[0-9a-f-]+$/);
  const calendar = page.getByRole("figure", { name: "Reply due date" });
  await expect(calendar).toContainText("December 2026");
  await expect(calendar.locator(".calendar__day")).toHaveText("31");
  await expect(calendar).toContainText("Thursday");
  await expect(
    page.getByText("Counted from the day after filing"),
  ).toBeVisible();
  await expect(page.getByText("First appeal by 30 January 2027")).toBeVisible();

  // Reminders: this build has no VAPID key, so it says so plainly.
  await page.getByRole("button", { name: "Remind me" }).click();
  await expect(page.getByRole("status")).toContainText(
    /Reminders are not switched on|cannot show reminders|Notifications are turned off/,
  );

  await page.getByLabel("Date of the reply").fill("2026-12-20");
  await page.getByRole("button", { name: "Save reply date" }).click();
  await expect(
    page.getByText("Reply received on 20 December 2026."),
  ).toBeVisible();
  await expect(page.getByText("First appeal by 19 January 2027")).toBeVisible();

  await page.getByRole("link", { name: "Write first appeal" }).click();
  await expect(
    page.getByRole("heading", { name: "First appeal" }),
  ).toBeVisible();
  const appeal = page.locator(".sheet");
  await expect(appeal).toContainText("First appeal under section 19(1)");
  await expect(appeal).toContainText("A. Applicant");
  await page.getByLabel("The reply left out what I asked for").check();
  await expect(page.locator(".stamp")).toHaveText("Ready to file");
  await pdfFrom(page, "rti-first-appeal.pdf");
  expect(violations).toEqual([]);
});

test("deleting needs a confirm the person triggers", async ({ page }) => {
  await seedFiledCase(page);
  await page.getByRole("link", { name: "All applications" }).click();
  const rows = page.locator(".register__row");
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  await rows
    .first()
    .getByRole("button", { name: /^Delete/ })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Delete this application?",
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await expect(rows).toHaveCount(before);
  await rows
    .first()
    .getByRole("button", { name: /^Delete/ })
    .click();
  await dialog.getByRole("button", { name: "Delete it" }).click();
  await expect(rows).toHaveCount(before - 1);
});

test("backup file round trip", async ({ page }) => {
  await seedFiledCase(page);
  await page.getByRole("link", { name: "All applications" }).click();
  await expect(page.locator(".register__row").first()).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save backup file" }).click(),
  ]);
  const json = await readFile((await file.path())!, "utf8");
  expect(JSON.parse(json)).toMatchObject({ app: "rti", version: 1 });
  await page.getByLabel("Restore from a backup file").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(json),
  });
  // Everything in the file is already here and no newer.
  await expect(page.getByRole("status")).toContainText(
    "Restored 0 saved applications.",
  );
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the problem form still suggests an office", async ({ page }) => {
    await page.goto("/");
    await page
      .getByLabel("Describe the problem in your own words")
      .fill(PROBLEM);
    await page.getByRole("button", { name: "Find the office" }).click();
    await expect(page.getByRole("heading", { name: OFFICE })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Write my application" }),
    ).toHaveAttribute("href", /\/draft\?authority=Employees/);
  });

  test("a state matter gets the state message", async ({ page }) => {
    await page.goto("/");
    await page
      .getByLabel("Describe the problem in your own words")
      .fill("My ration card was cancelled");
    await page.getByRole("button", { name: "Find the office" }).click();
    await expect(
      page.getByText("usually a State Government matter"),
    ).toBeVisible();
  });

  test("the Act reads without JavaScript", async ({ page }) => {
    await page.goto("/act");
    await page.getByRole("link", { name: "7(1)", exact: true }).click();
    await expect(page).toHaveURL(/\/act\/s7(\(|%28)1(\)|%29)$/);
    await expect(page.locator(".act-text")).toContainText("within thirty days");
    await expect(
      page.getByText("Right to Information Act, 2005, s. 7(1)"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Official text (PDF, DoPT)" }),
    ).toHaveAttribute("href", /rti\.dopt\.gov\.in/);
  });
});

// Chromium with JavaScript turned off by Playwright still parses <noscript>
// as text, so check the served HTML instead.
test("the device pages say, without JavaScript, that they need it", async ({
  request,
}) => {
  for (const path of ["/draft", "/cases", "/cases/x", "/cases/x/appeal"])
    expect(await (await request.get(path)).text(), path).toMatch(
      /<noscript><p class="note">[^<]*needs JavaScript/,
    );
});

test("unknown pages are a real 404; headers are set", async ({ request }) => {
  for (const path of ["/nope", "/act/s99"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
    expect(await res.text()).toContain("This page is not in the file");
  }
  const res = await request.get("/");
  const h = res.headers();
  const csp = h["content-security-policy"]!;
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  expect(nonce).toBeTruthy();
  expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  expect(csp).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["permissions-policy"]).toContain("camera=()");
  // Every inline script carries this response's nonce.
  const html = await res.text();
  for (const tag of html.match(/<script(?![^>]*\bsrc=)[^>]*>/g) ?? [])
    expect(tag).toContain(`nonce="${nonce}"`);
});

test("every page says it is not official and links to /about", async ({
  page,
}) => {
  for (const path of ["/", "/act", "/about", "/nope"]) {
    await page.goto(path);
    const footer = page.locator("footer");
    await expect(footer).toContainText(
      "Not an official government site. Not legal advice.",
    );
    await expect(footer.getByRole("link")).toHaveAttribute("href", "/about");
  }
});

// Axe on every route, at both widths, in both schemes.
const PAGES: [string, (page: Page) => Promise<unknown>][] = [
  ["home", (p) => p.goto("/")],
  [
    "home-office",
    async (p) => {
      await p.goto("/");
      await p
        .getByLabel("Describe the problem in your own words")
        .fill(PROBLEM);
      await p.getByRole("button", { name: "Find the office" }).click();
      await p.getByRole("heading", { name: OFFICE }).waitFor();
    },
  ],
  ["draft", openDraft],
  [
    "draft-stamped",
    async (p) => {
      await openDraft(p);
      await fillDraft(p);
      const handle = p.getByRole("button", { name: "Show the application" });
      if (await handle.isVisible()) await handle.click();
      await expect(p.locator(".stamp")).toHaveAttribute("data-press", "true");
      // Let the press and the ink finish before measuring.
      await p
        .locator(".stamp")
        .evaluate((el) =>
          Promise.all(el.getAnimations().map((a) => a.finished)),
        );
    },
  ],
  [
    "cases",
    async (p) => {
      await seedFiledCase(p);
      await p.getByRole("link", { name: "All applications" }).click();
      await p.locator(".register__row").first().waitFor();
    },
  ],
  ["case", seedFiledCase],
  [
    "appeal",
    async (p) => {
      await seedFiledCase(p);
      await p.getByRole("link", { name: "Write first appeal" }).click();
      await p
        .getByRole("heading", { name: /^First appeal under section 19/ })
        .waitFor();
    },
  ],
  ["act", (p) => p.goto("/act")],
  ["act-unit", (p) => p.goto("/act/s7(1)")],
  ["about", (p) => p.goto("/about")],
  ["not-found", (p) => p.goto("/nope")],
];

for (const [name, open] of PAGES)
  for (const width of [390, 1280])
    for (const colorScheme of ["light", "dark"] as const)
      test(`axe: ${name} at ${width}px ${colorScheme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme });
        await open(page);
        await page.evaluate(() => document.fonts.ready);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations).toEqual([]);
        if (process.env.SCREENSHOTS)
          await page.screenshot({
            path: `docs/screenshots/rti/${name}-${width}-${colorScheme}.png`,
            // On a phone the sheet is fixed to the bottom: keep what is seen.
            fullPage: !(width === 390 && name.startsWith("draft")),
          });
      });
