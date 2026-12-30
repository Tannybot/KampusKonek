import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test("phone 3D, camera swipe and guided walking without the API", async ({ page, context }) => {
  await page.route("**/campus-api/**", (r) => r.abort());
  await page.goto("/?view=walk");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".hud")).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".world")).toHaveAttribute("data-quality", "low");
  const session = await context.newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 160, y: 560 }],
  });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 302, y: 560 }],
  });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.locator(".compass")).not.toHaveAttribute("aria-label", "Heading 0 degrees");
  await page.getByLabel("Settings").tap();
  await page.getByText("Return to start").tap();
  await page.getByLabel("View Ronie").tap();
  await page.getByText("Walk here").tap();
  await expect(page.getByRole("dialog")).toContainText("Welcome to SNSU", { timeout: 15000 });
  await page.getByText("Keep exploring").tap();
  await expect(page.locator(".meter")).toContainText("1/5");
});
test("missing WebGL falls back to the interactive map", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return type === "webgl2" ? null : Reflect.apply(get, this, [type, ...args]);
    } as typeof get;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".flat-view")).toBeVisible();
  await page.getByRole("button", { name: "College Library", exact: true }).tap();
  await expect(page.getByRole("dialog")).toContainText("Learning resources");
});

test("long destination names leave the smallest phone's route controls usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?view=2d");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await page.getByLabel("Search campus").tap();
  await page.getByRole("textbox").fill("Electrical Engineering");
  await page.locator(".row").first().tap();
  await page.getByRole("button", { name: "Navigate", exact: true }).tap();
  const route = await page.locator(".route").boundingBox();
  const cancel = await page.getByLabel("Cancel route").boundingBox();
  const stick = await page.locator(".joystick").boundingBox();
  expect(cancel!.x + cancel!.width).toBeLessThanOrEqual(route!.x + route!.width);
  expect(route!.y + route!.height).toBeLessThan(stick!.y);
  await page.getByLabel("Auto walk").tap();
  await expect(page.getByLabel("Pause walk")).toBeVisible();
  await page.getByLabel("Cancel route").tap();
  await expect(page.locator(".route")).toHaveCount(0);
});
