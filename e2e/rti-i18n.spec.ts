import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { seedFiledCase } from "./rti-helpers";

// Hindi and Telugu: the switch, <html lang>, the cookie, no missing strings,
// axe at 390/1280 light/dark, and voice input with a stand-in microphone and
// a stand-in /api/transcribe. SCREENSHOTS=1 also writes
// docs/screenshots/rti/i18n/<page>-<lang>-<width>.png.

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "rti", "RTI app only");
});

const SCRIPT = { hi: /[\u0900-\u097F]/, te: /[\u0C00-\u0C7F]/ } as const;
const KEY_LEFT =
  /\b(site|nav|home|draft|cases?|appeal|act|about|voice|lang|lib|notFound|error)\.[a-z][\w.-]*\b/;

/** In `lang`: html lang set, the script used, no key or {slot} left. */
async function inLanguage(page: Page, lang: "hi" | "te") {
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  const text = await page.locator("body").innerText();
  expect(text).toMatch(SCRIPT[lang]);
  expect(text).not.toMatch(KEY_LEFT);
  expect(text).not.toMatch(/\{\w+\}/);
}

test("switch to Telugu and Hindi in the header; the cookie keeps it", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const languages = page.getByRole("navigation", { name: "Language" });
  await expect(
    languages.getByRole("link", { name: "English" }),
  ).toHaveAttribute("aria-current", "true");
  await languages.getByRole("link", { name: "తెలుగు" }).click();
  await expect(page).toHaveURL(/\?lang=te$/);
  await inLanguage(page, "te");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "మీకు ప్రభుత్వం నుండి ఏమి కావాలి?",
  );
  const [cookie] = (await context.cookies()).filter((c) => c.name === "lang");
  expect(cookie).toMatchObject({
    value: "te",
    path: "/",
    sameSite: "Lax",
    httpOnly: true,
  });
  // Pages opened from here on, without ?lang=, stay in Telugu.
  await page.getByRole("link", { name: "నా దరఖాస్తులు" }).first().click();
  await expect(page).toHaveURL(/\/cases$/);
  await inLanguage(page, "te");
  await page.goto("/about");
  await inLanguage(page, "te");

  await page
    .getByRole("navigation", { name: "భాష" })
    .getByRole("link", { name: "हिन्दी" })
    .click();
  await expect(page).toHaveURL(/\/about\?lang=hi$/);
  await inLanguage(page, "hi");
  await page.goto("/act");
  await inLanguage(page, "hi");

  await page.goto("/?lang=en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What do you need from the government?",
  );
});

test("the switch keeps the rest of the address", async ({ page }) => {
  await page.goto("/act?lang=hi");
  await expect(
    page
      .getByRole("navigation", { name: "भाषा" })
      .getByRole("link", { name: "తెలుగు" }),
  ).toHaveAttribute("href", "/act?lang=te");
});

test("an unknown ?lang= is English and sets no cookie", async ({
  page,
  context,
}) => {
  await page.goto("/?lang=fr");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect((await context.cookies()).some((c) => c.name === "lang")).toBe(false);
});

for (const lang of ["hi", "te"] as const)
  test(`key pages in ${lang}: no missing strings; the draft stays English`, async ({
    page,
  }) => {
    const path = await seedFiledCase(page);
    for (const p of [
      "/",
      "/draft",
      "/cases",
      path,
      `${path}/appeal`,
      "/act",
      "/act/s7(1)",
      "/about",
    ]) {
      await page.goto(`${p}${p.includes("?") ? "&" : "?"}lang=${lang}`);
      await page.locator("main h1").first().waitFor();
      await inLanguage(page, lang);
    }
    // The application itself is English, in an English-tagged sheet; the page
    // says why in the chosen language.
    await page.goto(`/draft?lang=${lang}`);
    await expect(page.locator(".sheet")).toHaveAttribute("lang", "en");
    await expect(page.locator(".sheet")).toContainText(
      "Right to Information Act, 2005",
    );
    await expect(page.locator("main")).toContainText(
      lang === "hi" ? "अंग्रेज़ी में" : "ఇంగ్లీషులో",
    );
  });

test("a filed case shows dates and status in Telugu", async ({ page }) => {
  const path = await seedFiledCase(page);
  await page.goto(`${path}?lang=te`);
  const calendar = page.getByRole("figure", { name: "జవాబు గడువు తేదీ" });
  await expect(calendar.locator(".calendar__day")).toHaveText("31");
  await expect(calendar).toContainText("డిసెంబర్");
  await expect(page.getByText("మొదటి అప్పీల్ 30 జనవరి, 2027 లోగా")).toBeVisible();
  await expect(page.getByText(/క్యాలెండర్ రోజుల్లో/)).toBeVisible();
});

// Axe on / and /draft in Hindi and Telugu, both widths, both schemes.
const PAGES: [string, (page: Page, lang: string) => Promise<unknown>][] = [
  ["home", (p, l) => p.goto(`/?lang=${l}`)],
  [
    "draft",
    async (p, l) => {
      await p.goto(`/draft?lang=${l}`);
      await expect(p).toHaveURL(/\/draft\?id=/);
      await expect(p.locator(".desk__actions button")).toBeEnabled();
    },
  ],
];
for (const lang of ["hi", "te"])
  for (const [name, open] of PAGES)
    for (const width of [390, 1280])
      for (const colorScheme of ["light", "dark"] as const)
        test(`axe: ${name} in ${lang} at ${width}px ${colorScheme}`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 900 });
          await page.emulateMedia({ colorScheme });
          await open(page, lang);
          await page.evaluate(() => document.fonts.ready);
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect(violations).toEqual([]);
        });

// Screenshots of /, /draft and /cases/:id in Hindi and Telugu, light.
test.describe("screenshots", () => {
  test.skip(!process.env.SCREENSHOTS, "SCREENSHOTS=1 only");
  for (const lang of ["hi", "te"])
    for (const width of [390, 1280])
      test(`${lang} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const path = await seedFiledCase(page);
        const shots: [string, string][] = [
          ["home", "/"],
          ["draft", "/draft"],
          ["case", path],
        ];
        for (const [name, p] of shots) {
          await page.goto(`${p}?lang=${lang}`);
          await page.locator("main h1").waitFor();
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({
            path: `docs/screenshots/rti/i18n/${name}-${lang}-${width}.png`,
            fullPage: !(width === 390 && name === "draft"),
          });
        }
      });
});

// ---------------------------------------------------------------- voice

/** A microphone and MediaRecorder that record `type` without a real device. */
function fakeMicrophone(page: Page, type = "audio/webm;codecs=opus") {
  return page.addInitScript((mime) => {
    const w = window as unknown as Record<string, unknown>;
    const track = {
      stopped: false,
      stop() {
        this.stopped = true;
      },
    };
    w.__track = track;
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: async () => ({ getTracks: () => [track] }) },
    });
    class FakeRecorder {
      static isTypeSupported = (t: string) => mime.startsWith(t);
      state = "inactive";
      mimeType = mime;
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      constructor(public stream: unknown) {}
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.ondataavailable?.({
          data: new Blob(["fake audio"], { type: mime }),
        });
        this.onstop?.();
      }
    }
    w.MediaRecorder = FakeRecorder;
  }, type);
}

test("Speak on the first page: records, sends once, fills the box", async ({
  page,
}) => {
  await fakeMicrophone(page);
  const sent: { url: string; type: string | null; body: string }[] = [];
  await page.route("**/api/transcribe**", async (route) => {
    const r = route.request();
    sent.push({
      url: r.url(),
      type: r.headers()["content-type"] ?? null,
      body: r.postData() ?? "",
    });
    await route.fulfill({ json: { text: "నా EPF క్లెయిమ్ పెండింగ్‌లో ఉంది" } });
  });
  await page.clock.install();
  await page.goto("/?lang=te");
  const box = page.getByLabel("సమస్యను మీ మాటల్లో చెప్పండి");
  await box.fill("మార్చి నుండి.");
  const speak = page.getByRole("button", { name: /^మాట్లాడండి/ });
  await expect(speak).toHaveAccessibleName("మాట్లాడండి (సమస్యను మీ మాటల్లో చెప్పండి)");
  await speak.click();
  const stop = page.getByRole("button", { name: /^ఆపండి/ });
  await expect(stop).toBeVisible();
  await expect(stop).toBeFocused();
  await page.clock.runFor(3_000);
  await expect(page.getByText(/^వింటున్నాం… 1:00 లో 0:0[3-5]$/)).toBeVisible();
  await stop.click();
  await expect(box).toHaveValue("మార్చి నుండి. నా EPF క్లెయిమ్ పెండింగ్‌లో ఉంది");
  await expect(page.locator(".speak__status")).toHaveText(
    "మీరు చెప్పింది చేర్చాం. ఒకసారి చూసి, తప్పుగా ఉన్నది మార్చండి.",
  );
  expect(sent).toHaveLength(1);
  expect(new URL(sent[0]!.url).searchParams.get("lang")).toBe("te");
  expect(sent[0]!.type).toBe("audio/webm;codecs=opus");
  expect(sent[0]!.body).toBe("fake audio");
  // The microphone is released.
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __track: { stopped: boolean } }).__track
          .stopped,
    ),
  ).toBe(true);
});

test("Speak stops by itself at one minute (iOS Safari's audio/mp4)", async ({
  page,
}) => {
  await fakeMicrophone(page, "audio/mp4");
  let type = "";
  await page.route("**/api/transcribe**", (route) => {
    type = route.request().headers()["content-type"] ?? "";
    return route.fulfill({ json: { text: "hello" } });
  });
  await page.clock.install();
  await page.goto("/?lang=en");
  await page.getByRole("button", { name: /^Speak/ }).click();
  await page.clock.runFor(58_000);
  await expect(page.getByText(/^Listening… 0:5\d of 1:00$/)).toBeVisible();
  await page.clock.runFor(3_000);
  await expect(
    page.getByLabel("Describe the problem in your own words"),
  ).toHaveValue("hello");
  expect(type).toBe("audio/mp4");
  await expect(page.getByRole("button", { name: /^Speak/ })).toBeVisible();
});

test("Speak on a question of the draft, in Hindi", async ({ page }) => {
  await fakeMicrophone(page);
  await page.route("**/api/transcribe**", (route) =>
    route.fulfill({ json: { text: "मेरे दावे की फ़ाइल नोटिंग की प्रतियाँ" } }),
  );
  await page.goto("/?lang=hi");
  await page.goto("/draft");
  await expect(
    page.getByRole("button", { name: "PDF डाउनलोड करें" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "बोलें (सवाल 1)" }).click();
  await page.getByRole("button", { name: "रोकें (सवाल 1)" }).click();
  await expect(page.getByLabel("सवाल 1", { exact: true })).toHaveValue(
    "मेरे दावे की फ़ाइल नोटिंग की प्रतियाँ",
  );
  // The words are the person's own: they go into the English sheet as said.
  await expect(page.locator(".sheet")).toContainText(
    "मेरे दावे की फ़ाइल नोटिंग की प्रतियाँ",
  );
});

test("voice resting for the day, too many tries, and a blocked microphone", async ({
  page,
}) => {
  await fakeMicrophone(page);
  let status = 503;
  await page.route("**/api/transcribe**", (route) =>
    route.fulfill({ status, json: { error: "x" } }),
  );
  await page.goto("/?lang=te");
  const speak = page.getByRole("button", { name: /^మాట్లాడండి/ });
  const said = page.locator(".speak__status");
  await speak.click();
  await page.getByRole("button", { name: /^ఆపండి/ }).click();
  await expect(said).toHaveText(
    "ఈ రోజుకు వాయిస్ సౌకర్యం విశ్రాంతి తీసుకుంటోంది. దయచేసి టైప్ చేయండి.",
  );
  status = 429;
  await speak.click();
  await page.getByRole("button", { name: /^ఆపండి/ }).click();
  await expect(said).toContainText("చాలా సార్లు");
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("denied", "NotAllowedError"));
  });
  await speak.click();
  await expect(said).toContainText("మైక్రోఫోన్ ఆపివేయబడింది");
});

// The button is in the server's HTML, so nothing moves when the page
// hydrates; without JavaScript it is hidden. (Chromium with JavaScript turned
// off by Playwright still parses <noscript> as text: check the HTML.)
test("Speak is in the first HTML and hidden without JavaScript", async ({
  request,
}) => {
  const html = await (await request.get("/?lang=te")).text();
  expect(html).toMatch(/<button[^>]*speak__button[^>]*>మాట్లాడండి/);
  expect(html).toContain(
    "<noscript><style>.speak{display:none}</style></noscript>",
  );
});

test("no Speak button where the browser cannot record", async ({ page }) => {
  await page.addInitScript(() => {
    delete (window as unknown as Record<string, unknown>).MediaRecorder;
  });
  await page.goto("/");
  await expect(
    page.getByLabel("Describe the problem in your own words"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Speak/ })).toHaveCount(0);
});

test("/api/transcribe refuses other origins and non-audio", async ({
  request,
  baseURL,
}) => {
  const url = "/api/transcribe?lang=en";
  const audio = { "Content-Type": "audio/webm" };
  expect(
    (
      await request.post(url, {
        headers: { ...audio, Origin: "https://evil.example" },
        data: Buffer.from("x"),
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post(url, {
        headers: { "Content-Type": "text/plain", Origin: baseURL! },
        data: "x",
      })
    ).status(),
  ).toBe(415);
  const res = await request.get("/");
  expect(res.headers()["permissions-policy"]).toContain("microphone=(self)");
});
