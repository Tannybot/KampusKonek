import { test, expect } from "@playwright/test";

test("3D walkthrough, keyboard, search and saved progress", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?view=walk");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".hud")).toBeVisible({ timeout: 40000 });
  await expect(page.locator("canvas")).toBeVisible();
  await page.keyboard.down("w");
  await expect(page.locator(".interact")).toContainText("Talk to Ronie", { timeout: 14000 });
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  await expect(page.getByRole("dialog")).toContainText("Welcome to SNSU");
  await page.getByText("Keep exploring").click();
  await expect(page.locator(".meter")).toContainText("1/5");
  await page.keyboard.press("/");
  await page.getByRole("textbox").fill("college library");
  await page.locator(".row").first().click();
  await page.getByRole("button", { name: "Navigate", exact: true }).click();
  await expect(page.locator(".route")).toContainText("College Library");
  await page.getByLabel("Cancel route").click();
  await page.keyboard.press("m");
  await expect(page.getByRole("dialog")).toContainText("Campus plan");
  await page.getByLabel("Zoom in").click();
  await expect(page.locator(".plan-frame")).toHaveAttribute("data-movable", "true");
  await page.getByLabel("Fit campus").click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByLabel("Settings").click();
  await page.getByText("2D map", { exact: true }).click();
  await expect(page.locator(".flat-view")).toBeVisible();
  await page.reload();
  await expect(page.locator(".meter")).toContainText("1/5");
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("2D tour auto walk and achievement", async ({ page }) => {
  await page.goto("/?view=2d");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  for (const [i, title] of [
    "Ronie",
    "Student Center · Right wing",
    "Registrar Office",
    "College Library",
    "Medical Clinic",
  ].entries()) {
    await page.locator(".dock").getByText("Directory").click();
    await page.getByRole("textbox").fill(title);
    await page.locator(".row").filter({ hasText: title }).first().click();
    await page.getByText("Walk here").click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 40000 });
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.getByLabel("Close").click();
    await expect(page.locator(".meter")).toContainText(String(i + 1) + "/5");
  }
  await page.locator(".dock").getByText("Passport").click();
  await expect(page.locator(".chosen")).toContainText("Stamp challenge ready");
  await expect(page.locator(".mission-heading")).toContainText("Earned");
  await page.locator(".passport-answer").filter({ hasText: "College Library" }).click();
  await expect(page.locator(".passport-quiz")).toContainText("Try again");
  await expect(page.locator(".passport-award")).toHaveCount(0);
  await page.getByText("Review stops", { exact: true }).click();
  await expect(page.locator(".checkpoint.checked")).toHaveCount(5);
  await page.getByText("Back to challenge", { exact: true }).click();
  await page.locator(".passport-answer").filter({ hasText: "Registrar Office" }).click();
  await expect(page.locator(".passport-award")).toContainText("Stamp collected!");
  await page.getByText("View my stamps").click();
  const collected = page.locator(".stamp-slot.collected");
  await expect(collected).toHaveCount(1);
  await expect(collected).toContainText("Campus explorer");
  const date = await collected.locator("small").innerText();
  await page.reload();
  await page.locator(".dock").getByText("Passport").click();
  await page.getByRole("button", { name: /My stamps/ }).click();
  await expect(collected.locator("small")).toHaveText(date);
  await collected.click();
  await page.getByRole("button", { name: "Next mission" }).click();
  await expect(page.locator(".mission-heading")).toContainText("Student essentials");
});
test("phone viewport, touch movement and directory", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  await page.goto("/?view=2d");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".joystick")).toBeVisible();
  const joystick = await page.locator(".joystick").boundingBox();
  const session = await ctx.newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: joystick!.x + joystick!.width / 2, y: joystick!.y + 8 }],
  });
  await expect(page.locator(".interact")).toContainText("Ronie");
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.locator(".interact").tap();
  await expect(page.getByRole("dialog")).toContainText("Welcome to SNSU");
  await page.getByLabel("Close").tap();
  await page.getByLabel("Search campus").tap();
  await page.getByRole("textbox").fill("Registrar");
  await expect(page.locator(".listing")).toContainText("Office directory");
  await ctx.close();
});
