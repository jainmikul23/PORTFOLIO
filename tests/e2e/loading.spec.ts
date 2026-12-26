import { expect, test } from "@playwright/test";

test("the first screen is readable while the portrait is still downloading", async ({ page }) => {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/particles/hero.*", async (route) => {
    await waiting;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  try {
    await expect(page.locator("#hero h1")).toBeInViewport();
    await expect(page.locator("#hero p").last()).toHaveCSS("opacity", "1");
    await expect(page.locator("#art svg")).toBeVisible();
    await expect(page.locator("#art canvas")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.locator("#art [data-painted] canvas")).toBeVisible();
  await expect(page.locator("#art svg")).toHaveCSS("opacity", "0");
});

test("only public documents reuse the production reload cache", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Service worker response inspection uses Chromium");
  const first = await page.goto("/");
  test.skip(first?.headers()["cache-control"]?.includes("no-store") ?? false, "Development server");
  await expect
    .poll(() => page.evaluate(async () => !!(await caches.match(location.href))))
    .toBe(true);
  const reload = await page.reload();
  expect(reload?.fromServiceWorker()).toBe(true);
  await expect(page.locator("#art [data-painted]")).toBeVisible();
  const query = await page.goto("/?source=portfolio");
  expect(query?.fromServiceWorker()).toBe(false);
  const paths = await page.evaluate(async () => {
    const cache = await caches.open("portfolio-pages-v1");
    return (await cache.keys()).map((req) => new URL(req.url).pathname);
  });
  expect(paths).toEqual(["/"]);
});
