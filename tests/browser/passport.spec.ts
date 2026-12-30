import { test, expect } from "@playwright/test";

test("phone passport starts a 3D mission, saves a name and credits only nearby stops", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await btn("Passport").tap();
  await btn("Edit passport name").tap();
  await page.getByRole("textbox", { name: "Passport nickname" }).fill("Sam");
  await btn("Save nickname").tap();
  await page.locator(".passport-row").filter({ hasText: "Meet the guides" }).tap();
  await page.locator(".checkpoint").filter({ hasText: "Ace" }).tap();
  await expect(page.locator(".checkin-strip")).toHaveCount(0);
  await btn("Back").tap();
  await expect(page.locator(".passport-counter")).toContainText("0 of 7");
  await page.locator(".passport-cta").tap();
  await expect(page.locator(".checkin-strip")).toContainText("1/7", { timeout: 35000 });
  await btn("Keep exploring").tap();
  await expect(page.locator(".meter")).toHaveText("1/7");
  await page.goto("/?view=aerial");
  await btn("Passport").tap();
  await expect(page.locator(".passport-name")).toContainText("Sam");
  await expect(page.locator(".passport-row.chosen")).toContainText("1 / 7");
  await page.locator(".passport-row.chosen").tap();
  await expect(page.locator(".passport-cta")).toContainText("Continue mission · Alexander");
  await context.close();
});

test("passport works offline and resumes a guided route", async ({ page }) => {
  await page.route("**/campus-api/**", (r) => r.abort());
  await page.goto("/?view=2d#passport");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".passport-row")).toHaveCount(5);
  await page.getByLabel("Close").click();
  await page.keyboard.press("p");
  await page.locator(".passport-cta").click();
  await expect(page.locator(".checkin-strip")).toContainText("1/5", { timeout: 10000 });
  await page.getByRole("button", { name: /Next · Student Center/ }).click();
  await expect(page.locator(".checkin-strip")).toContainText("2/5", { timeout: 15000 });
  await page.locator(".checkin-strip").click();
  await expect(page.locator(".checkpoint.checked")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".flat-view")).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.locator(".passport-counter")).toContainText("2 of 5");
});
