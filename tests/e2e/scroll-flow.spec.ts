import { expect, test } from "@playwright/test";

test("project previews settle flat and reverse their entrance on the way back", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  const preview = page.locator("#projects article").first().locator("a").first();
  const frame = preview.locator("[data-action]");
  const scale = () =>
    frame.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a);
  const top = await preview.evaluate((el) => scrollY + el.getBoundingClientRect().top);
  const scroll = (portion: number) =>
    page.evaluate(([y, offset]) => window.scrollTo(0, y! - innerHeight * offset!), [top, portion]);

  await scroll(0.92);
  await expect.poll(scale).toBeLessThan(0.96);
  await scroll(0.35);
  await expect.poll(scale).toBeGreaterThan(0.999);
  await expect(frame.locator("img")).toHaveCSS("transform", "none");
  await scroll(0.92);
  await expect.poll(scale).toBeLessThan(0.96);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(frame).toHaveCSS("transform", "none");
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
