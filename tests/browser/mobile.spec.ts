import { test, expect, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const landscape = [
  { width: 568, height: 320 },
  { width: 844, height: 390 },
];

async function checkLayout(page: Page, selectors: string) {
  const controls = await page
    .locator(selectors)
    .evaluateAll((elements) =>
      elements.map((el) => ({ name: el.className, ...el.getBoundingClientRect().toJSON() })),
    );
  expect(controls).toHaveLength(selectors.split(",").length);
  const { width, height } = page.viewportSize()!;
  for (const [i, box] of controls.entries()) {
    expect(box.width, box.name).toBeGreaterThan(0);
    expect(box.left, box.name).toBeGreaterThanOrEqual(0);
    expect(box.top, box.name).toBeGreaterThanOrEqual(0);
    expect(box.right, box.name).toBeLessThanOrEqual(width);
    expect(box.bottom, box.name).toBeLessThanOrEqual(height);
    for (const other of controls.slice(i + 1)) {
      expect(
        box.right <= other.left ||
          box.left >= other.right ||
          box.bottom <= other.top ||
          box.top >= other.bottom,
        `${box.name} overlaps ${other.name}`,
      ).toBe(true);
    }
  }
}

test("phone 3D, camera swipe and guided walking without the API", async ({ page, context }) => {
  await page.route("**/campus-api/**", (r) => r.abort());
  await page.goto("/?view=walk");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".hud")).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".world")).toHaveAttribute("data-quality", "low");
  await expect(page.locator(".identity p")).toBeVisible();
  await expect(page.locator(".quest-title")).toBeVisible();
  await expect(page.locator(".minimap b")).toBeVisible();
  await expect(page.locator(".walk-menu")).toBeVisible();
  for (const size of landscape) {
    await page.setViewportSize(size);
    await checkLayout(page, ".task, .tools, .minimap, .joystick, .modes, .run, .interact");
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(async () => {
    await expect(page.locator("#mark-entrance")).toBeVisible();
    await expect(page.locator("#mark-ronie")).toBeVisible();
    await checkLayout(page, ".task, .minimap, #mark-entrance, #mark-ronie, .interact");
  }).toPass({ timeout: 10000 });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 844 });
    const [task, compass, minimap, stick, modes, run] = await Promise.all(
      [".task", ".compass", ".minimap", ".joystick", ".modes", ".run"].map(async (selector) =>
        page.locator(selector).evaluate((element) => element.getBoundingClientRect().toJSON()),
      ),
    );
    expect(compass.left).toBeGreaterThan(task.right);
    expect(minimap.top).toBeGreaterThan(compass.bottom);
    expect(minimap.left).toBeGreaterThan(task.right);
    expect(modes.left).toBeGreaterThan(stick.right);
    expect(run.bottom).toBeLessThan(modes.top);
  }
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

test("landscape setup, floating joystick and rotating while moving", async ({ page, context }) => {
  await page.setViewportSize(landscape[0]);
  await page.goto("/?view=2d");
  const enter = page.getByRole("button", { name: "Enter campus" });
  await expect(enter).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Style", exact: true }).tap();
  await page.getByRole("button", { name: "Skin tone 4" }).tap();
  await expect(enter).toBeInViewport({ ratio: 1 });
  await enter.tap();
  await expect(page.locator(".joystick")).toBeVisible();
  for (const size of landscape) {
    await page.setViewportSize(size);
    await checkLayout(
      page,
      ".mode-banner, .tools, .joystick, .zoom-tools, .dock, .run, .plan-frame",
    );
  }

  const session = await context.newCDPSession(page);
  const stick = page.locator(".joystick");
  const center = (selector = ".joystick") =>
    page.locator(selector).evaluate((el) => {
      const b = el.getBoundingClientRect();
      return Math.round(b.top + b.height / 2);
    });
  const neutral = async () => (await center()) === (await center(".joystick span"));
  const player = page.locator(".mapart > g:last-child");
  const start = await player.getAttribute("transform");
  const rest = (await stick.boundingBox())!;
  expect(rest.x).toBeGreaterThan(24);
  expect(rest.y + rest.height).toBeLessThan(landscape[1].height - 24);
  const y = Math.round(rest.y - 10);
  const finger = { x: Math.round(rest.x + rest.width / 2), y, id: 1 };
  const touch = (type: "touchStart" | "touchMove" | "touchCancel", points = [finger]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await touch("touchStart");
  await expect.poll(center).toBe(y);
  await expect.poll(neutral).toBe(true);
  const runner = (await page.locator(".run").boundingBox())!;
  const run = { x: runner.x + runner.width / 2, y: runner.y + runner.height / 2, id: 2 };
  await touch("touchStart", [finger, run]);
  await touch("touchMove", [{ ...finger, y: y - 50 }, run]);
  await expect.poll(neutral).toBe(false);
  await expect(player).not.toHaveAttribute("transform", start!);
  await touch("touchCancel", []);
  await expect.poll(neutral).toBe(true);
  await expect.poll(center).toBe(Math.round(rest.y + rest.height / 2));

  await touch("touchStart");
  await touch("touchMove", [{ ...finger, y: y - 50 }]);
  await expect.poll(neutral).toBe(false);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(neutral).toBe(true);
  await expect(stick).toBeInViewport({ ratio: 1 });
  await touch("touchCancel", []);
  await page.getByLabel("Zoom in").tap();
  await expect(page.locator(".plan-frame")).toHaveAttribute("data-movable", "true");
});

test("a mission stays usable as the passport rotates between phone and tablet sizes", async ({
  page,
}) => {
  await page.goto("/?view=2d#passport");
  await page.getByRole("button", { name: "Enter campus" }).tap();
  await page.locator(".passport-row").filter({ hasText: "Meet the guides" }).tap();
  for (const size of [
    ...landscape,
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    await expect(page.locator(".passport-cta")).toBeInViewport({ ratio: 1 });
    await checkLayout(page, ".passport-header, .checkpoint-list, .passport-cta");
    await expect(page.locator(".passport-cta")).toContainText("Ronie");
  }
  await page.locator(".checkpoint").filter({ hasText: "Alexander" }).tap();
  await expect(page.locator(".greeting")).toContainText("Alexander");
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
  await page.setViewportSize({ width: 320, height: 480 });
  await checkLayout(page, ".mode-banner, .route, .joystick, .plan-frame, .dock, .run, .zoom-tools");
  for (const size of landscape) {
    await page.setViewportSize(size);
    await checkLayout(
      page,
      ".mode-banner, .route, .joystick, .plan-frame, .dock, .run, .zoom-tools",
    );
  }
  await page.getByLabel("Auto walk").tap();
  await expect(page.getByLabel("Pause walk")).toBeVisible();
  await page.getByLabel("Cancel route").tap();
  await expect(page.locator(".route")).toHaveCount(0);
});
