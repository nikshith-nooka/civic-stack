import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The Civic Stack homepage (apps/home). Light only: the page has no dark mode.
// SCREENSHOTS=1 also writes apps/home/docs/home-<width>.png.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "home", "Homepage only");
});

test("loads as plain HTML with the disclaimer, and runs no JavaScript", async ({
  page,
}) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  expect(response?.headers()["content-security-policy"]).toContain(
    "script-src 'none'",
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Free tools that make Indian government information usable.",
  );
  await expect(
    page.getByText(
      "Not an official government website. Not legal or medical advice.",
    ),
  ).toHaveCount(2); // hero and footer
  await expect(page.locator("script")).toHaveCount(0);
});

test("every in-page link has a target and every local link resolves", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  const anchors = hrefs.filter((h) => h.startsWith("#"));
  expect(anchors.length).toBeGreaterThan(5);
  for (const h of anchors) await expect(page.locator(h)).toHaveCount(1);
  for (const h of new Set(hrefs.filter((h) => h.startsWith("/"))))
    expect((await request.get(h)).status(), h).toBe(200);
  // The skip link is the first stop for the keyboard.
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
});

for (const width of [390, 1280]) {
  test(`${width}px: every image loads, no axe violations`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    // Nothing wider than the screen.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    const images = page.locator("img");
    expect(await images.count()).toBe(5);
    for (const img of await images.all()) {
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    await page.evaluate(() => document.fonts.ready);
    // Open the answers too, so axe checks them.
    for (const d of await page.locator("details").all())
      await d.evaluate((el) => el.setAttribute("open", ""));

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);

    if (process.env.SCREENSHOTS) {
      for (const d of await page.locator("details").all())
        await d.evaluate((el) => el.removeAttribute("open"));
      await page.evaluate(() => window.scrollTo(0, 0));
      // Let the marker finish drawing.
      await page
        .locator(".excerpt mark")
        .evaluate((el) =>
          Promise.all(el.getAnimations().map((a) => a.finished)),
        );
      await page.screenshot({
        path: `apps/home/docs/home-${width}.png`,
        fullPage: true,
      });
    }
  });
}
