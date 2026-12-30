import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("local editor authentication and publishing", async ({ page, baseURL }) => {
  test.skip(
    !process.env.TEST_LOCAL_EDITOR || baseURL !== "http://localhost:3000",
    "Only run against an isolated local development API.",
  );
  const token = readFileSync(".local/admin-token.txt", "utf8").trim();
  await page.goto("/admin");
  await page.getByLabel("Administrator token").fill("wrong-token");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("status")).toContainText("Invalid");
  await page.getByLabel("Administrator token").fill(token);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator(".admin nav .portrait")).toHaveCount(7);
  await expect(
    page.getByRole("button", { name: "Ace", exact: true }).locator("img"),
  ).toHaveAttribute("src", "/guides/ace.webp");
  await page.getByText("Academic programs", { exact: true }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Academic programs");
  await page.getByText("Ronie", { exact: true }).click();
  const title = page.getByLabel("Name", { exact: true });
  const original = await title.inputValue();
  await title.fill("Ronie Test");
  await page.getByText("Publish", { exact: true }).click();
  try {
    await expect(page.getByRole("status")).toContainText("published");
    const data = await (await page.request.get("/campus-api/content")).json();
    expect(data.places.find((p: { id: string }) => p.id === "ronie").name).toBe("Ronie Test");
  } finally {
    await title.fill(original);
    await page.getByText("Publish", { exact: true }).click();
    await expect(page.getByRole("status")).toContainText("published");
  }
  await page.getByLabel("Sign out").click();
  await expect(page.getByLabel("Administrator token")).toBeVisible();
});
