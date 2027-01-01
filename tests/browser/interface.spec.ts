import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("all personality, wardrobe and color controls work with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?view=2d");
  const traits = page.locator(".trait-grid button");
  await expect(traits).toHaveCount(6);
  for (const trait of await traits.all()) {
    await trait.click();
    await expect(trait).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".trait-grid [aria-pressed=true]")).toHaveCount(1);
  }
  await button(page, "Style").click();
  for (const picker of await page.locator(".char-step").all()) {
    const value = picker.locator("span");
    const start = await value.innerText();
    await picker.getByRole("button", { name: /Next/ }).click();
    await expect(value).not.toHaveText(start);
    await picker.getByRole("button", { name: /Previous/ }).click();
    await expect(value).toHaveText(start);
  }
  await button(page, "Next outfit").click();
  const swatches = page.locator(".char-swatches button");
  await expect(swatches).toHaveCount(20);
  for (const color of await swatches.all()) {
    await color.click();
    await expect(color).toHaveAttribute("aria-pressed", "true");
  }
  await button(page, "Enter campus").click();
  await button(page, "Settings").click();
  await button(page, "Edit character").click();
  await button(page, "Style").click();
  for (const name of ["Skin tone 6", "Hair color 7", "Outfit color 7"]) {
    await expect(button(page, name)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(page.locator(".char-panel")).toHaveCSS("animation-iteration-count", "1");
  const duration = await page.locator(".char-panel").evaluate((el) =>
    parseFloat(getComputedStyle(el).animationDuration),
  );
  expect(duration).toBeLessThan(.001);
});

test("directory, guide articles, map controls and dialog focus survive repeated navigation", async ({
  page,
}) => {
  await page.goto("/?view=2d");
  await button(page, "Enter campus").click();
  await button(page, "Directory").click();
  await button(page, "Student guide").click();
  const articles = page.locator(".topic");
  await expect(articles).toHaveCount(5);
  for (const article of await articles.all()) {
    await article.locator("summary").click();
    await expect(article).toHaveAttribute("open", "");
    await article.locator("summary").click();
  }
  await button(page, "Places").click();
  const field = page.getByRole("textbox");
  await field.fill("no matching location");
  await expect(page.getByRole("dialog")).toContainText("No matches");
  await field.fill("College Library");
  await page.locator(".listing .row").first().click();
  await expect(page.getByRole("dialog").getByRole("heading")).toHaveCount(1);
  await button(page, "Back").click();
  await expect(page.getByRole("dialog").getByRole("heading")).toHaveText("Directory");
  await button(page, "Close").click();
  await page.locator(".dock").getByText("Map", { exact: true }).click();
  const plan = page.getByRole("dialog");
  await expect(plan.locator(".map-pin")).toHaveCount(40);
  await plan.getByLabel("Zoom in").click();
  await plan.getByLabel("Zoom out").click();
  await expect(plan.getByLabel("Zoom out")).toBeDisabled();
  await plan.getByLabel("Fit campus").click();
  await plan.getByLabel("Find a place").fill("Registrar");
  await plan.locator(".row").first().click();
  await expect(plan.getByRole("heading")).toHaveText("Registrar Office");
  await expect(plan.getByLabel("Close")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(plan).toHaveCount(0);
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Controls" })).toBeVisible();
});

test("preview poses, map camera tools, menu and walk settings preserve their state", async ({ page }) => {
  const btn = (name: string) => button(page, name);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator(".turntable canvas")).toBeVisible({ timeout: 30000 });
  await btn("Rotate right").click();
  await btn("Rotate left").click();
  for (const pose of ["walk", "run", "wave", "idle"]) {
    await btn("Preview " + pose).click();
    await expect(btn("Preview " + pose)).toHaveAttribute("aria-pressed", "true");
  }
  await btn("Enter campus").click();
  const atlas = page.locator(".atlas");
  await expect(atlas).toHaveAttribute("data-zoom", "1.00", { timeout: 30000 });
  // Hold through the press animation so a displaced label would miss the pointer release.
  await btn("College Library").click({ delay: 180 });
  await expect(page.getByRole("dialog", { name: "College Library" })).toBeVisible();
  await btn("Close").click();
  await btn("Zoom out").click();
  await expect(atlas).toHaveAttribute("data-zoom", "0.72");
  await btn("Rotate map").click();
  await expect(atlas).toHaveAttribute("data-yaw", "1.61");
  await btn("Fit SNSU Main Campus").click();
  await expect(atlas).toHaveAttribute("data-zoom", "0.93");
  await btn("Aerial").click();
  await expect(atlas).toHaveAttribute("data-tilt", "0.58");
  await btn("Tilt camera").click();
  await expect(atlas).toHaveAttribute("data-tilt", "0.90");
  await btn("Menu").click();
  await btn("Settings").click();
  for (const quality of ["Low", "High", "Auto"]) {
    await btn(quality).click();
    await expect(btn(quality)).toHaveAttribute("aria-pressed", "true");
  }
  const toggle = page.getByRole("button", { name: /Walk markers/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await btn("Controls & help").click();
  await btn("Back").click();
  await btn("Walk").click();
  await expect(page.locator(".walking-ui")).toBeVisible({ timeout: 30000 });
  await btn("Expand map").click();
  await expect(page.getByRole("heading", { name: "Campus plan" })).toBeVisible();
  await btn("Close").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await btn("Fullscreen").click();
    await btn("Exit fullscreen").click();
    await expect(btn("Fullscreen")).toBeVisible();
  }
  const compass = page.locator(".compass");
  for (const key of ["j", "l"]) {
    await page.keyboard.down(key);
    await expect(compass).not.toHaveAttribute("aria-label", "Heading 0 degrees");
    await page.keyboard.up(key);
    await page.keyboard.press("r");
    await expect(compass).toHaveAttribute("aria-label", "Heading 0 degrees");
  }
  await page.locator(".task").click();
  await expect(page.locator(".passport-index")).toBeVisible();
  await btn("Edit passport name").click();
  await page.getByLabel("Passport nickname").fill("Discard");
  await btn("Cancel edit").click();
  await expect(page.locator(".passport-name")).not.toContainText("Discard");
  expect(errors).toEqual([]);
});
