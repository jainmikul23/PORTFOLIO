import { expect, test, type Page } from "@playwright/test";

const portrait = (page: Page) => page.getByRole("img", { name: "Mikul Jain wearing sunglasses" });

type PaintLog = { portraitStates: string[] };
const states = (page: Page) =>
  page.evaluate(() => (document as Document & PaintLog).portraitStates);

test.beforeEach(async ({ page }) => {
  // Observe before hydration so a quick reload or a brief unwanted animation is detectable.
  await page.addInitScript(() => {
    const log: string[] = [];
    (document as Document & PaintLog).portraitStates = log;
    new MutationObserver((records) => {
      for (const { target } of records) {
        if (!(target instanceof HTMLElement) || !target.closest("#art")) continue;
        const state = target.dataset.painted;
        if (state && log.at(-1) !== state) log.push(state);
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-painted"] });
  });
});

async function sweepFace(page: Page) {
  const box = (await portrait(page).boundingBox())!;
  const y = box.y + box.height * 0.38;
  const left = box.x + box.width * 0.35;
  const right = box.x + box.width * 0.62;
  await page.mouse.move(left, y);
  await page.mouse.move(right, y, { steps: 10 });
  await page.mouse.move(left, y, { steps: 10 });
}

test("reloading replays the particle entrance and settles within four seconds", async ({
  page,
}) => {
  await page.goto("/");
  await expect(portrait(page)).toHaveAttribute("data-painted", "rest");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect
    .poll(() => states(page), { timeout: 4000, intervals: [100] })
    .toEqual(["moving", "rest"]);
});

test("reduced motion skips the entrance and keeps the particles still during a sweep", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(portrait(page)).toHaveAttribute("data-painted", "rest");
  const canvas = portrait(page).locator("canvas");
  const before = await canvas.screenshot();
  await sweepFace(page);
  expect((await canvas.screenshot()).equals(before)).toBe(true);
  expect(await states(page)).toEqual(["rest"]);
});

test("quick changes in cursor direction produce one continuous dispersion and recovery", async ({
  page,
}) => {
  await page.goto("/");
  await expect(portrait(page)).toHaveAttribute("data-painted", "rest");
  const canvas = portrait(page).locator("canvas");
  const rest = await canvas.screenshot();
  await sweepFace(page);
  await expect(portrait(page)).toHaveAttribute("data-painted", "moving");
  const scattered = await canvas.screenshot();
  expect(scattered.equals(rest)).toBe(false);
  expect((await canvas.screenshot()).equals(scattered)).toBe(false);
  await expect(portrait(page)).toHaveAttribute("data-painted", "rest");
  expect((await canvas.screenshot()).equals(rest)).toBe(true);
  expect(await states(page)).toEqual(["moving", "rest", "moving", "rest"]);
});
