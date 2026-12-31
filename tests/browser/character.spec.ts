import { test, expect, type Page } from "@playwright/test";

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
async function position(page: Page) {
  return page
    .locator("svg.mapart>g:last-child")
    .evaluate((el) => el.getAttribute("transform")!.split(")")[0].slice(10).split(" ").map(Number));
}

test("new player styles a character, previews movement, walks by click and edits a saved profile", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?view=walk");
  const btn = (name: string) => button(page, name);
  await expect(page.locator(".creator canvas")).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".world,.hud")).toHaveCount(0);
  await expect(page.locator(".trait-grid button")).toHaveCount(6);
  await page.getByLabel("Nickname").fill("Ari");
  await btn("Creative").click();
  await expect(btn("Creative")).toHaveAttribute("aria-pressed", "true");
  await btn("Rotate left").click();
  await btn("Preview run").click();
  await expect(page.locator(".turntable")).toHaveAttribute("data-pose", "5.9");
  await btn("Style").click();
  await btn("Next build").click();
  await btn("Next hair").click();
  await btn("Skin tone 4").click();
  await expect(page.locator(".char-steppers")).toContainText("Petite");
  await btn("Enter campus").click();
  await btn("Walk through the gate").click({ timeout: 35000 });
  await expect(page.locator(".interact")).toContainText("Talk to Ronie", { timeout: 15000 });
  await page.mouse.click(875, 488);
  await expect(btn("Stop walking")).toBeVisible();
  await expect.poll(async () => (await position(page))[0], { timeout: 10000 }).toBeGreaterThan(2);
  await expect(btn("Stop walking")).toHaveCount(0);
  await page.mouse.move(710, 460);
  await page.mouse.down();
  await page.mouse.move(850, 510, { steps: 4 });
  await page.mouse.up();
  await expect(btn("Stop walking")).toHaveCount(0);
  await page.keyboard.press("p");
  await expect(page.locator(".passport-name")).toContainText("Ari");
  await expect(page.locator(".passport-name")).toContainText("Creative");
  await btn("Close").click();
  await page.reload();
  await expect(page.locator(".walking-ui")).toBeVisible({ timeout: 35000 });
  await btn("Settings").click();
  await btn("Edit character").click();
  await expect(page.getByLabel("Nickname")).toHaveValue("Ari");
  await expect(btn("Creative")).toHaveAttribute("aria-pressed", "true");
  await btn("Style").click();
  await expect(page.locator(".char-steppers")).toContainText("Petite");
  await expect(btn("Skin tone 4")).toHaveAttribute("aria-pressed", "true");
  await btn("Shuffle style").click();
  await btn("Personality").click();
  await btn("Driven").click();
  await btn("Save changes").click();
  await expect(page.locator(".walking-ui")).toBeVisible({ timeout: 35000 });
  await page.keyboard.press("p");
  await expect(page.locator(".passport-name")).toContainText("Driven");
  expect(errors).toEqual([]);
});

test("2D tap movement, interruption, arrow keys and a simulated controller", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.goto("/?view=2d");
  await expect(page.getByLabel("Character portrait")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await button(page, "Outgoing").tap();
  await button(page, "Enter campus").tap();
  const map = page.locator(".flat-view .mapart");
  await expect(map).toBeVisible();
  const target = await map.evaluate((el) => {
    const p = new DOMPoint(6, 41.5).matrixTransform((el as SVGSVGElement).getScreenCTM()!);
    return { x: p.x, y: p.y };
  });
  await page.touchscreen.tap(target.x, target.y);
  await expect(button(page, "Stop walking")).toBeVisible();
  await expect.poll(async () => (await position(page))[1]).toBeLessThan(71);
  await page.keyboard.down("ArrowRight");
  await expect(button(page, "Stop walking")).toHaveCount(0);
  const x = (await position(page))[0];
  await expect.poll(async () => (await position(page))[0]).toBeGreaterThan(x + 0.3);
  await page.keyboard.up("ArrowRight");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => [{ connected: true, mapping: "standard", axes: [-1, 0, 0, 0], buttons: [] }],
    });
  });
  await expect.poll(async () => (await position(page))[0]).toBeLessThan(x - 0.25);
  await ctx.close();
});

test("previous check-ins survive onboarding and cancelling edits", async ({ page }) => {
  await page.addInitScript(() => {
    const key = "kk-snsu-main-plan-v1";
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({ holder: "Kai", visited: ["ronie"], character: { personality: 45 } }),
      );
  });
  await page.goto("/?view=2d#passport");
  await expect(page.getByLabel("Nickname")).toHaveValue("Kai");
  await button(page, "Thoughtful").click();
  await button(page, "Enter campus").click();
  await expect(page.locator(".passport-counter")).toContainText("1 of 5");
  await button(page, "Close").click();
  await button(page, "Settings").click();
  await button(page, "Edit character").click();
  await button(page, "Curious").click();
  await button(page, "Cancel changes").click();
  await expect(page.locator(".hud")).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.locator(".passport-name")).toContainText("Thoughtful");
  await expect(page.locator(".passport-counter")).toContainText("1 of 5");
});

test("SNSU uniforms can be inspected, animated, saved and switched on a phone", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const btn = (name: string) => button(page, name);
  const uniform = (sex: string) =>
    page.waitForResponse((r) => r.url().endsWith("/students/" + sex + ".glb") && r.ok());
  const male = uniform("male");
  await page.goto("/?view=walk");
  await male;
  await expect(btn("Male")).toHaveAttribute("aria-pressed", "true");
  await Promise.all([uniform("female"), btn("Female").tap()]);
  await btn("Inspect uniform").tap();
  await btn("Preview wave").tap();
  await expect(page.locator(".turntable")).toHaveAttribute("data-close", "true");
  await expect(btn("Preview wave")).toHaveAttribute("aria-pressed", "true");
  await btn("Show full uniform").tap();
  for (const size of [
    { width: 320, height: 640 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size);
    await expect(btn("Enter campus")).toBeInViewport({ ratio: 1 });
    const choice = await btn("Thoughtful").boundingBox();
    const enter = await btn("Enter campus").boundingBox();
    expect(choice!.y + choice!.height).toBeLessThan(enter!.y);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await btn("Thoughtful").tap();
  await btn("Style").tap();
  await expect(page.locator(".char-steppers")).toContainText("SNSU uniform");
  await expect(btn("Outfit color")).toHaveCount(0);
  await expect(btn("Enter campus")).toBeInViewport({ ratio: 1 });
  await btn("Enter campus").tap();
  await expect(page.locator(".world canvas")).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".walking-ui")).toBeVisible({ timeout: 30000 });
  await page.goto("/?view=walk#character");
  await expect(btn("Female")).toHaveAttribute("aria-pressed", "true");
  await btn("Male").tap();
  await expect(btn("Male")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".creator canvas")).toBeVisible();
  expect(errors).toEqual([]);
  await ctx.close();
});
