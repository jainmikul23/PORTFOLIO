import { test, expect } from "@playwright/test";

test("shows a personal photo without video or 3D and keeps project links working", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Built with logic.Made to feel.",
  );
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Mikul Jain outdoors by the water" })).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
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
