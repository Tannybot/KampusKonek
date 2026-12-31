import { expect, test } from "@playwright/test";

test("the seal and the main entrance persist across the map, street view and editor", async ({
  page,
}) => {
  await page.goto("/?view=map");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  const checkSeal = async () => {
    const seal = page.locator('img[src="/snsu-seal.png"]:visible').first();
    await expect(seal).toBeVisible();
    await expect
      .poll(() => seal.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBe(512);
  };
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(page.locator(".atlas-ui")).toBeVisible({ timeout: 30000 });
  await checkSeal();
  await expect(page.locator("link[rel=icon]")).toHaveAttribute("href", /icon\.png/);
  await expect(page.locator("link[rel=apple-touch-icon]")).toHaveAttribute(
    "href",
    /apple-icon\.png/,
  );
  await button("Main entrance").click();
  await button("Start at main entrance").click();
  await expect(page.locator(".portal-tag")).toBeVisible({ timeout: 30000 });
  await checkSeal();
  await expect(page.locator(".quest-title")).toBeVisible();
  await expect(page.locator(".dock")).toBeVisible();
  const modes = await page.locator(".modes").boundingBox();
  const minimap = await page.locator(".minimap").boundingBox();
  const dock = await page.locator(".dock").boundingBox();
  expect(minimap!.x + minimap!.width).toBeLessThan(modes!.x);
  expect(modes!.x + modes!.width).toBeLessThan(dock!.x);
  await expect(button("View Ronie").locator("img")).toHaveAttribute("src", "/guides/ronie.webp");
  await page.keyboard.down("w");
  await expect(page.locator(".interact")).toContainText("Ronie");
  await page.keyboard.up("w");
  await expect(page.locator(".portal-tag")).toHaveCount(0);
  await button("Aerial").click();
  await expect(page.locator(".atlas.aerial")).toBeVisible();
  await button("Search campus").click();
  await page.getByRole("textbox").fill("main entrance");
  await page.locator(".row").filter({ hasText: "Main entrance" }).click();
  await button("Start at main entrance").click();
  await expect(page.locator(".portal-tag")).toBeVisible({ timeout: 30000 });
  await page.goto("/admin");
  await checkSeal();
});
