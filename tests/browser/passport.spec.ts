import { test, expect } from "@playwright/test";

test("phone passport starts a 3D mission, saves a name and credits only nearby stops", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await btn("Passport").tap();
  await btn("Edit passport name").tap();
  await page.getByRole("textbox", { name: "Passport nickname" }).fill("Sam");
  await btn("Save nickname").tap();
  await page.locator(".passport-row").filter({ hasText: "Meet the guides" }).tap();
  await page.locator(".checkpoint").filter({ hasText: "Ace" }).tap();
  await expect(page.locator(".checkin-strip")).toHaveCount(0);
  await btn("Back").tap();
  await expect(page.locator(".passport-counter")).toContainText("0 of 7");
  await page.locator(".passport-cta").tap();
  await expect(page.locator(".checkin-strip")).toContainText("1/7", { timeout: 35000 });
  await btn("Keep exploring").tap();
  await expect(page.locator(".meter")).toHaveText("1/7");
  await page.goto("/?view=aerial");
  await btn("Passport").tap();
  await expect(page.locator(".passport-name")).toContainText("Sam");
  await expect(page.locator(".passport-row.chosen")).toContainText("1 / 7");
  await page.locator(".passport-row.chosen").tap();
  await expect(page.locator(".passport-cta")).toContainText("Continue mission · Alexander");
  await context.close();
});

test("passport works offline and resumes a guided route", async ({ page }) => {
  await page.route("**/campus-api/**", (r) => r.abort());
  await page.goto("/?view=2d#passport");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".passport-row")).toHaveCount(5);
  await page.getByLabel("Close").click();
  await page.keyboard.press("p");
  await page.locator(".passport-cta").click();
  await expect(page.locator(".checkin-strip")).toContainText("1/5", { timeout: 10000 });
  await expect(page.locator(".checkin-strip .ink-arc")).toHaveCount(1);
  await expect(page.locator(".checkin-strip")).toContainText("Also counts toward Meet the guides");
  await page.getByRole("button", { name: /Next · Student Center/ }).click();
  await expect(page.locator(".checkin-strip")).toContainText("2/5", { timeout: 15000 });
  await page.locator(".checkin-strip").click();
  await expect(page.locator(".checkpoint.checked")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".flat-view")).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.locator(".passport-counter")).toContainText("2 of 5");
});

test("a shared out-of-order stop inks the matching segments and restores its note", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("kk-snsu-main-plan-v1", JSON.stringify({ visited: ["library"] }));
  });
  await page.goto("/?view=2d#passport");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  await expect(page.locator(".mission-heading .ink-arc")).toHaveCount(1);
  await expect(page.locator(".passport-progress i").nth(3)).toHaveAttribute("data-filled", "true");
  await expect(page.locator(".checkpoint.upcoming")).toContainText("Ronie");
  await expect(page.locator(".field-note")).toContainText("research materials");
  await page.locator(".passport-row").filter({ hasText: "Labs and learning" }).click();
  await expect(page.locator(".checkpoint.checked")).toHaveCount(1);
  await expect(page.locator(".checkpoint.checked")).toContainText("College Library");
  await expect(page.locator(".passport-award")).toHaveCount(0);
});

test("stamp drag supports wrong answers, reviewing field notes, and keyboard completion", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const visited = ["ronie", "student-east", "registrar", "library", "clinic"];
    localStorage.setItem("kk-snsu-main-plan-v1", JSON.stringify({ visited }));
  });
  await page.goto("/?view=2d#passport");
  await page.getByRole("button", { name: "Enter campus" }).click({ timeout: 30000 });
  const wrong = page.getByRole("button", { name: "College Library" });
  await page.locator(".stamp-handle").dragTo(wrong);
  await expect(wrong).toBeDisabled();
  await expect(page.locator(".passport-quiz")).toContainText("Try again");
  await page.getByRole("button", { name: "Review stops" }).click();
  await expect(page.locator(".field-note")).toHaveCount(5);
  await expect(page.locator(".checkpoint").filter({ hasText: "Registrar Office" })).toContainText(
    "Certificate of Registration",
  );
  await page.getByRole("button", { name: "Back to challenge" }).click();
  await expect(wrong).toBeDisabled();
  await page.getByRole("button", { name: "Registrar Office" }).press("Enter");
  await expect(page.locator(".passport-award")).toContainText("Stamp collected!");
});

test("a touch stamp can be cancelled, rotated and placed on a guide", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const visited = ["ronie", "alexander", "bob", "cloed", "shane", "mj-luis", "kenn"];
    localStorage.setItem("kk-snsu-main-plan-v1", JSON.stringify({ visited }));
  });
  await page.goto("/?view=2d#passport");
  await page.getByRole("button", { name: "Enter campus" }).tap({ timeout: 30000 });
  await page.locator(".passport-row").filter({ hasText: "Meet the guides" }).tap();
  const session = await context.newCDPSession(page);
  const handle = page.locator(".stamp-handle");
  const choice = page.getByRole("button", { name: "Shane" });
  for (const cancel of [true, false]) {
    if (!cancel) await page.setViewportSize({ width: 568, height: 320 });
    await expect(handle).toBeInViewport({ ratio: 1 });
    await expect(choice).toBeInViewport({ ratio: 1 });
    const center = (el: Element) => {
      const box = el.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    };
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [await handle.evaluate(center)],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [await choice.evaluate(center)],
    });
    await expect(choice).toHaveAttribute("data-target", "true");
    await session.send("Input.dispatchTouchEvent", {
      type: cancel ? "touchCancel" : "touchEnd",
      touchPoints: [],
    });
    if (cancel) {
      await expect(choice).toHaveAttribute("data-target", "false");
      await expect(page.locator(".passport-award")).toHaveCount(0);
    }
  }
  await expect(page.locator(".passport-award")).toContainText("Stamp collected!");
  await expect(page.getByRole("button", { name: "View my stamps" })).toBeInViewport({ ratio: 1 });
  await context.close();
});
