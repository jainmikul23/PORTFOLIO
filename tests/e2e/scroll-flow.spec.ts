import { expect, test } from "@playwright/test";

test("the artwork follows the scroll position and reverses on the way back", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  const art = page.locator("#projects article").first().locator("svg").first().locator("..");
  const rotation = () =>
    art.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).b);
  const center = await art.evaluate((el) => {
    const frame = el.parentElement!.getBoundingClientRect();
    return scrollY + frame.top + frame.height / 2;
  });
  const scroll = (portion: number) =>
    page.evaluate(
      ([y, offset]) => window.scrollTo(0, y! - innerHeight * offset!),
      [center, portion],
    );

  await scroll(0.8);
  await expect.poll(rotation).toBeLessThan(-0.04);
  await scroll(0.2);
  await expect.poll(rotation).toBeGreaterThan(0.04);
  await scroll(0.8);
  await expect.poll(rotation).toBeLessThan(-0.04);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(art).toHaveCSS("transform", "none");
  await expect(page.locator("#projects h2 span").first()).toHaveCSS("transform", "none");
});

test("long-distance navigation arrives at contact and returns to the full header", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.getByRole("link", { name: "Let’s talk", exact: true }).click();
  await expect(page.locator("#contact")).toBeFocused();
  await expect(page.getByLabel("Your Name", { exact: true })).toBeInViewport();
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect(page.locator("#hero")).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(1);
});
