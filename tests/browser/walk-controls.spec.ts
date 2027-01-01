import { expect, test, type Page } from "@playwright/test";

async function enter(page: Page) {
  await page.goto("/?view=walk");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Enter campus").click({ timeout: 30000 });
  await button("Walk through the gate").click({ timeout: 35000 });
  await expect(page.locator(".interact")).toContainText("Talk to Ronie", { timeout: 15000 });
}

function position(page: Page) {
  return page
    .locator("svg.mapart>g:last-child")
    .evaluate((el) => el.getAttribute("transform")!.split(")")[0].slice(10).split(" ").map(Number));
}

test("the creator shows loading feedback until its rig is available", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => (release = resolve));
  let downloads = 0;
  await page.route("**/students/male.glb", async (route) => {
    downloads++;
    await pending;
    await route.continue();
  });
  const loading = page.locator(".turntable [role=status]");
  try {
    await page.goto("/?view=walk", { waitUntil: "domcontentloaded" });
    await expect(loading).toBeVisible({ timeout: 30000 });
    await expect.poll(() => downloads, { timeout: 30000 }).toBe(1);
  } finally {
    release();
  }
  await expect(loading).toHaveCount(0, { timeout: 30000 });
  await expect(page.locator(".turntable canvas")).toBeVisible();
  expect(downloads).toBe(1);
});

test("tap the rendered guide, block held inputs in the dialog and check in once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter(page);
  const start = await position(page);
  // Ronie's torso, below the projected marker at the default 1280x800 camera.
  await page.mouse.click(375, 484);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Welcome to SNSU");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => [
        { connected: true, mapping: "standard", axes: [], buttons: [{ pressed: true }] },
      ],
    });
  });
  await page.keyboard.down("w");
  await page.keyboard.down("e");
  await page.getByText("Keep exploring").click();
  await expect(dialog).toHaveCount(0);
  // Repeat events from a key first pressed inside a modal must not leak out.
  await page.keyboard.down("w");
  await page.keyboard.down("e");
  await page.waitForTimeout(350);
  await page.keyboard.up("e");
  await page.keyboard.up("w");
  await expect(dialog).toHaveCount(0);
  expect(await position(page)).toEqual(start);
  await expect(page.locator(".meter")).toContainText("1/5");
  await page.keyboard.press("e");
  await expect(dialog).toContainText("Welcome to SNSU");
  await expect(page.locator(".meter")).toContainText("1/5");
});

test("a touch near the joystick center stays neutral and a cancelled swipe cannot walk", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await enter(page);
    const start = await position(page);
    const client = await context.newCDPSession(page);
    const box = (await page.locator(".joystick").boundingBox())!;
    const finger = { x: box.x + box.width / 2 + 1, y: box.y + box.height / 2, id: 1 };
    const camera = { x: 206, y: 506, id: 2 };
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [finger, camera],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [finger, { ...camera, x: 310 }],
    });
    await expect(page.locator(".compass")).not.toHaveAttribute("aria-label", "Heading 0 degrees");
    await client.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await expect(page.locator(".joystick[data-held]")).toHaveCount(0);
    await expect(page.getByLabel("Stop walking")).toHaveCount(0);
    expect(await position(page)).toEqual(start);
  } finally {
    await context.close();
  }
});
