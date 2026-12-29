import { expect, test } from "@playwright/test";

test("home page shows the simulation banner", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("SIMULATION");
  await expect(page.getByRole("heading", { name: "Original explainers" })).toBeVisible();
});

test("mobile watch page plays a local video element", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/watch/usb-c-wattage-label");
  await expect(page.getByRole("status")).toContainText("SIMULATION");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("USB-C");
  const video = page.locator("video");
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute("controls", "");
});

test("open redirect parameter is rejected", async ({ request }) => {
  const response = await request.get("/go/kettle01?url=https://evil.example");
  expect(response.status()).toBe(400);
});

test("studio stays private", async ({ page }) => {
  await page.goto("/studio");
  await expect(page).toHaveURL(/login/);
});
