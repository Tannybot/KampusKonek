import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const directory = {
  revision: 1,
  ...JSON.parse(readFileSync("packages/world/content.json", "utf8")),
  articles: JSON.parse(readFileSync("packages/world/handbook.json", "utf8")),
};

test("incomplete API content and invalid routes leave the offline map usable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/campus-api/content", (route) =>
    route.fulfill({ json: { ...directory, missions: [] } }),
  );
  await page.route("**/campus-api/route", (route) =>
    route.fulfill({
      json: {
        layout: "snsu-main-plan-v1",
        path: [
          [0, 0],
          [1, 2],
        ],
      },
    }),
  );
  const content = page.waitForResponse("**/campus-api/content");
  await page.goto("/?view=2d");
  await content;
  await page.getByRole("button", { name: "Enter campus" }).click();
  await page.getByRole("button", { name: "College Library", exact: true }).click();
  const response = page.waitForResponse("**/campus-api/route");
  await page.getByRole("button", { name: "Navigate", exact: true }).click();
  await response;
  await expect(page.locator(".route")).toContainText("College Library");
  await expect(page.locator(".flat-view polyline").first()).toHaveAttribute(
    "points",
    /-4\.5,-1\.5$/,
  );
  expect(errors).toEqual([]);
});

test("signing out cancels an in-flight publish", async ({ page }) => {
  await page.route("**/campus-api/admin", (route) => route.fulfill({ json: directory }));
  let release!: () => void;
  const paused = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/campus-api/content", async (route) => {
    await paused;
    await route.fulfill({ json: { ...directory, revision: 2 } });
  });
  await page.goto("/admin");
  await page.getByLabel("Administrator token").fill("mock-token");
  await page.getByRole("button", { name: "Sign in" }).click();
  const publishing = page.waitForRequest("**/campus-api/content");
  await page.getByRole("button", { name: "Publish" }).click();
  const request = await publishing;
  const cancelled = page.waitForEvent("requestfailed", (r) => r === request);
  await page.getByLabel("Sign out").click();
  release();
  await cancelled;
  await expect(page.getByLabel("Administrator token")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
});
