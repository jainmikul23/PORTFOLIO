import { test, expect } from "@playwright/test";
import portraits from "../../public/particles/manifest.json" with { type: "json" };

test("switches between the particle portrait and glass orbit, then opens a case study", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Mikul JainFull stack developer",
  );
  await expect(page.locator("#hero canvas")).toHaveCount(1);
  await expect(page.locator("video")).toHaveCount(0);

  await expect(page.getByRole("button", { name: "Particles" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#art [data-painted]")).toBeVisible();
  await expect(page.locator("#art img, #about img")).toHaveCount(0);
  await page.getByRole("button", { name: "Orbit", exact: true }).click();
  const pauseBtn = page.getByRole("button", { name: "Pause", exact: true });
  await expect(pauseBtn).toBeVisible({ timeout: 12000 });
  await pauseBtn.click();
  await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Particles" }).click();
  await expect(page.locator("#art [data-painted]")).toBeVisible();
  await expect(page.getByRole("img", { name: "Mikul Jain outdoors by the water" })).toBeAttached();
  await page.getByRole("link", { name: "Explore my work", exact: true }).click();
  await expect(page.locator("#projects")).toBeInViewport();
  await page.getByRole("link", { name: "Explore HealthDost", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/healthdost/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("HealthDost");
});

test("keeps content and navigation available with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Let’s talk", exact: true }).click();
  await expect(page.getByLabel("Your Name", { exact: true })).toBeInViewport();
});

test("each UI preview opens the correct demo or case study", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const captures: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "image" && /\/(projects|previews)\//.test(request.url())) {
      captures.push(request.url());
    }
  });
  await page.goto("/");
  await expect(page.locator("#art [data-painted]")).toBeVisible();
  expect(captures).toEqual([]);
  const projects = [
    ["relay-workspace", "https://relay-workspace.parthnagar.dev/"],
    ["healthdost", "/projects/healthdost"],
    ["civic-issue-system", "https://minor-project-t1cf.onrender.com/"],
    ["online-examination-system", "/projects/online-examination-system"],
    ["banking-management-system", "https://atheria-reserve.vercel.app/"],
  ] as const;
  await expect(page.locator("#projects canvas")).toHaveCount(0);
  for (const [slug, destination] of projects) {
    await page
      .locator(`#projects article:has(h3 a[href="/projects/${slug}"])`)
      .scrollIntoViewIfNeeded();
    const screenshot = page.locator(`#projects img[src="/projects/${slug}.png"]`);
    await screenshot.scrollIntoViewIfNeeded();
    await expect
      .poll(() => screenshot.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThanOrEqual(1600);
    expect(await screenshot.evaluate((el: HTMLImageElement) => el.currentSrc)).toContain(
      `/previews/${slug}.webp`,
    );
    const link = page.locator(`#projects a:has(img[src="/projects/${slug}.png"])`);
    await expect(link).toHaveAttribute("href", destination);
    if (destination.startsWith("https")) await expect(link).toHaveAttribute("target", "_blank");
    await expect(page.locator(`#projects h3 a[href="/projects/${slug}"]`)).toHaveCount(1);
  }
  await page.getByRole("link", { name: "Read HealthDost case study" }).click();
  await expect(
    page.getByRole("link", { name: "View full screenshot", exact: true }),
  ).toHaveAttribute("href", "/projects/healthdost.png");
  await expect(page.locator("main header img")).toHaveAttribute("src", "/projects/healthdost.png");
});

test("the social links use the branded assets", async ({ page }) => {
  await page.goto("/");
  for (const area of ["#hero", "#contact", "footer"]) {
    await expect(page.locator(`${area} a[href*="github.com"] img`)).toHaveAttribute(
      "src",
      "/brands/github-white.svg",
    );
    await expect(page.locator(`${area} a[href*="linkedin.com"] img`)).toHaveAttribute(
      "src",
      "/brands/linkedin.png",
    );
  }
});

test("restores every original achievement image", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#journey canvas")).toHaveCount(0);
  for (const image of [
    "codespire-top10.jpg",
    "kriyeta-finalist.jpg",
    "mikul-hackathon-award.jpg",
    "quantnexaai-intern-round1.jpg",
  ]) {
    const photo = page.locator(`#journey img[src="/images/${image}"]`);
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveCSS("object-fit", "contain");
    await expect
      .poll(() => photo.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0);
  }
  await page.getByRole("button", { name: /View original HackDay/ }).click();
  const viewer = page.getByRole("dialog");
  await expect(viewer.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});

for (const webgl of [true, false]) {
  test(`particles scatter and return without a photo layer (WebGL ${webgl ? "on" : "off"})`, async ({
    page,
  }) => {
    if (!webgl)
      await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
          value(this: HTMLCanvasElement, ...args: unknown[]) {
            return args[0] === "webgl2" ? null : Reflect.apply(getContext, this, args);
          },
        });
      });
    const requests: string[] = [];
    page.on("request", (request) => requests.push(new URL(request.url()).pathname));
    await page.goto("/");
    const portrait = page.getByRole("img", { name: "Mikul Jain wearing sunglasses" });
    await expect(portrait).toHaveAttribute("data-painted", "rest");
    await expect(portrait.locator("img")).toHaveCount(0);
    const canvas = portrait.locator("canvas");
    const rest = await canvas.screenshot();
    const box = (await canvas.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.48, box.y + box.height * 0.38);
    await expect(portrait).toHaveAttribute("data-painted", "moving");
    expect((await canvas.screenshot()).equals(rest)).toBe(false);
    await expect(portrait).toHaveAttribute("data-painted", "rest");
    expect((await canvas.screenshot()).equals(rest)).toBe(true);
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(page.locator("#about [data-painted] canvas")).toBeVisible();
    expect(requests).toContain(portraits.hero);
    expect(requests).toContain(portraits.about);
    expect(requests.filter((path) => path.endsWith(".bin"))).toEqual([]);
    expect(
      requests.filter((path) =>
        /\/(mikul-jain|particles-portrait|particles-pool)\.jpg$/.test(path),
      ),
    ).toEqual([]);
  });
}

test("contact preserves the draft when direct delivery isn't configured", async ({ page }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({ json: { success: true, method: "client_compose" } }),
  );
  await page.goto("/#contact");
  await page.getByLabel("Your Name", { exact: true }).fill("Test User");
  await page.getByLabel("Your Email Address").fill("user@example.com");
  await page.getByLabel("Your Message or Project Brief").fill("Example portfolio inquiry");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your draft is ready.")).toBeVisible();
  await page.getByRole("button", { name: "Edit draft" }).click();
  await expect(page.getByLabel("Your Message or Project Brief")).toHaveValue(
    "Example portfolio inquiry",
  );
});
