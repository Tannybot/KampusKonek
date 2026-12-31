import { test, expect } from "@playwright/test";
const roster = ["Shane", "Ronie", "Kenn", "Cloed", "Ace", "Mj Luis", "Alexander"];

test("guide selection keeps full sprites, names and tour actions together on resize", async ({
  page,
}) => {
  await page.route("**/campus-api/**", (route) => route.abort());
  await page.goto("/?view=2d");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Enter campus").click();
  await button("Settings").click();
  await button("Meet the guides").click();
  const cards = page.locator(".guide-roster button");
  await expect(cards.locator("strong")).toHaveText(roster);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height, columns] of [
    [1440, 900, 4],
    [1024, 768, 4],
    [768, 1024, 4],
    [390, 844, 4],
    [320, 568, 4],
    [568, 320, 7],
    [844, 390, 7],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(button("Start the guide tour")).toBeInViewport({ ratio: 1 });
    const positions = await cards.evaluateAll((elements) =>
      elements.map((el) => {
        const img = el.querySelector("img")!;
        const label = el.querySelector("strong")!;
        const box = el.getBoundingClientRect();
        return {
          top: Math.round(box.top),
          fit: getComputedStyle(img).objectFit,
          below: label.getBoundingClientRect().top >= img.getBoundingClientRect().bottom - 0.5,
          fits: el.scrollWidth <= el.clientWidth && box.left >= 0 && box.right <= innerWidth,
        };
      }),
    );
    expect(positions.filter((p) => p.top === positions[0].top)).toHaveLength(columns);
    for (const position of positions)
      expect(position).toMatchObject({ fit: "contain", below: true, fits: true });
  }
  await cards.last().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".greeting")).toContainText("Alexander");
  await button("Back").click();
  await expect(cards).toHaveCount(7);
});

test("offline 2D map, search and introductions show the same guide portraits", async ({ page }) => {
  await page.route("**/campus-api/**", (route) => route.abort());
  await page.goto("/?view=2d");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".flat-view .map-pin image")).toHaveCount(7);
  const ace = page.getByRole("button", { name: "Ace", exact: true });
  await expect(ace.locator("image")).toHaveAttribute("href", "/guides/ace.webp");
  await page.getByLabel("Search campus").click();
  await page.getByRole("textbox").fill("Ace");
  const row = page.locator(".listing .row").filter({ hasText: "Computer labs" });
  await expect(row.locator("img")).toHaveAttribute("src", "/guides/ace.webp");
  await row.click();
  await expect(page.locator(".greeting")).toContainText("I’m Ace");
  await expect(page.locator(".details img")).toHaveAttribute("src", "/guides/ace.webp");
});

test("Map and Aerial can navigate, inspect labels, zoom, orbit and start Walk", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const atlas = page.locator(".atlas");
  await expect(btn("Map")).toHaveAttribute("aria-pressed", "true", { timeout: 30000 });
  await expect(btn("College Library")).toBeVisible();
  await btn("Show labels").click();
  await expect(btn("College Library")).toBeHidden();
  await btn("Show labels").click();
  await btn("College Library").click();
  await expect(page.getByRole("dialog")).toContainText("Learning resources");
  await btn("Navigate").click();
  await expect(page.locator(".atlas-route")).toContainText("College Library");
  await btn("Aerial").click();
  await expect(atlas).toHaveClass(/aerial/);
  await expect(atlas).toHaveAttribute("data-tilt", "0.58");
  await page.mouse.move(560, 380);
  await page.mouse.down();
  await page.mouse.move(715, 455, { steps: 10 });
  await page.mouse.up();
  await expect(atlas).not.toHaveAttribute("data-tilt", "0.58");
  await btn("Align to plan").click();
  await expect(atlas).toHaveAttribute("data-yaw", "0.00");
  await expect(page.locator(".orient small")).toHaveText("0°");
  await btn("Zoom in").click();
  await expect(atlas).toHaveAttribute("data-zoom", "1.41");
  await btn("Fit campus").click();
  await expect(atlas).toHaveAttribute("data-zoom", "0.72");
  await btn("Auto walk").click();
  await expect(page.locator(".walking-ui .route")).toContainText("College Library", {
    timeout: 30000,
  });
  await btn("Pause walk").click();
  await btn("Map").click();
  await expect(page.locator(".atlas-route")).toBeVisible();
  await btn("Cancel route").click();
  await expect(page.locator(".atlas-route")).toHaveCount(0);
  await page.setViewportSize({ width: 568, height: 320 });
  await btn("Aerial").click();
  await expect(atlas).toHaveAttribute("data-yaw", "-0.59");
  await expect(page.locator(".orient small")).toHaveText("326°");
  await expect
    .poll(() =>
      page.evaluate(() => {
        const controls = document.querySelector(".camera-tools")!.getBoundingClientRect();
        return Array.from(document.querySelectorAll(".atlas-pin")).some((pin) => {
          if (getComputedStyle(pin).visibility === "hidden") return false;
          const rect = pin.getBoundingClientRect();
          return (
            rect.left < controls.right &&
            rect.right > controls.left &&
            rect.top < controls.bottom &&
            rect.bottom > controls.top
          );
        });
      }),
    )
    .toBe(false);
  expect(errors).toEqual([]);
});
test("phone introductions, map focus and first meeting", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await btn("Meet the guides").tap();
  await expect(page.locator(".guide-row")).toHaveCount(7);
  for (const [index, name] of roster.entries()) {
    const row = page.locator(".guide-row").nth(index);
    const src = "/guides/" + name.toLowerCase().replace(" ", "-") + ".webp";
    await expect(row).toContainText(name);
    await expect(row.locator("img")).toHaveAttribute("src", src);
    await row.tap();
    const portrait = page.locator(".details .portrait");
    await expect(portrait).toHaveAttribute("src", src);
    await expect
      .poll(() => portrait.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBe(366);
    await expect(page.locator(".greeting")).toContainText(name);
    await btn("Back").tap();
  }
  await page.locator(".guide-row").filter({ hasText: "Mj Luis" }).tap();
  await btn("Show on map").tap();
  await expect(btn("Mj Luis")).toBeVisible();
  await expect(btn("Mj Luis").locator("img")).toHaveAttribute("src", "/guides/mj-luis.webp");
  await expect(page.locator(".atlas")).toHaveAttribute("data-zoom", "3.90");
  await btn("Meet the guides").tap();
  await btn("Start the guide tour").tap();
  await expect(page.locator(".greeting")).toContainText("Ronie");
  await btn("Walk here").tap();
  await expect(page.locator(".walking-ui .meter")).toContainText("1/7", { timeout: 30000 });
  await btn("Keep exploring").tap();
  await btn("Map").tap();
  await btn("Meet the guides").tap();
  await expect(page.locator(".meet-progress")).toContainText("1 / 7");
  const ronie = page.locator(".guide-row").filter({ hasText: "Ronie" });
  await expect(ronie.locator(".guide-check")).toBeVisible();
  await expect(btn("Continue the guide tour")).toBeVisible();
  await ctx.close();
});

test("the right-side aerial link frames the new wing and leaves normal views unchanged", async ({
  page,
}) => {
  await page.goto("/?view=aerial&focus=right-side");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("Enter campus").click({ timeout: 30000 });
  const atlas = page.locator(".atlas.aerial");
  await expect(atlas).toHaveAttribute("data-yaw", "-1.03", { timeout: 30000 });
  await expect(atlas).toHaveAttribute("data-tilt", "0.64");
  await expect(page.locator("#pin-alexander")).toBeHidden();
  await btn("Fit campus").click();
  await expect(atlas).toHaveAttribute("data-zoom", "0.72");
  await btn("Map").click();
  await expect(page).not.toHaveURL(/focus=right-side/);
  await expect(btn("Exit Gate 2")).toBeVisible();
  await btn("Exit Gate 2").click();
  await expect(page.getByRole("dialog")).toContainText("Magallanes");
  await btn("Close").click();
  await btn("Aerial").click();
  await expect(atlas).toHaveAttribute("data-yaw", "-0.59");
});
