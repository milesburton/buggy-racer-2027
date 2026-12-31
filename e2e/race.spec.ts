import { expect, type Page, test } from "@playwright/test";

const watchErrors = (page: Page): string[] => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
};

const screen = (page: Page) => page.locator("#screen");

test("plays from the title to a finish and back without errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?autopilot");
  await expect(screen(page)).toHaveAttribute("data-mode", "title");
  await page.keyboard.press("Enter");
  await expect(screen(page)).toHaveAttribute("data-mode", "racing");
  await expect(screen(page)).toHaveAttribute("data-mode", "over", { timeout: 90_000 });
  await expect(screen(page)).toHaveAttribute("data-outcome", "finished");
  await page.waitForTimeout(700);
  await page.keyboard.press("Enter");
  await expect(screen(page)).toHaveAttribute("data-mode", "title");
  expect(errors).toEqual([]);
});

test("chooses a course, pauses, runs out of time, restarts and keeps the best", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await page.goto("./");
  await page.clock.runFor(200);
  await page.keyboard.press("3");
  await page.clock.runFor(100);
  await expect(screen(page)).toHaveAttribute("data-course", "breakwater");
  await page.keyboard.press("Enter");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(2000);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.press("p");
  await page.clock.runFor(100);
  await expect(screen(page)).toHaveAttribute("data-mode", "paused");
  const score = await screen(page).getAttribute("data-score");
  await page.clock.runFor(2000);
  await expect(screen(page)).toHaveAttribute("data-score", score!);
  await page.keyboard.press("p");
  await page.clock.runFor(30_000);
  await expect(screen(page)).toHaveAttribute("data-mode", "over");
  await expect(screen(page)).toHaveAttribute("data-outcome", "time-up");
  const best = await screen(page).getAttribute("data-best");
  expect(Number(best)).toBeGreaterThan(0);
  await page.keyboard.press("r");
  await page.clock.runFor(100);
  await expect(screen(page)).toHaveAttribute("data-mode", "racing");
  await page.reload();
  await page.clock.runFor(200);
  await page.keyboard.press("3");
  await page.clock.runFor(100);
  await expect(screen(page)).toHaveAttribute("data-best", best!);
  expect(errors).toEqual([]);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, viewport: { width: 640, height: 400 } });

  test("taps to choose, race, pause and carry on", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("./");
    await expect(screen(page)).toHaveAttribute("data-mode", "title");
    await page.touchscreen.tap(620, 200);
    await expect(screen(page)).toHaveAttribute("data-course", "redrock");
    await page.touchscreen.tap(320, 200);
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    await page.touchscreen.tap(30, 60);
    await expect(screen(page)).toHaveAttribute("data-mode", "paused");
    await page.touchscreen.tap(320, 200);
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    expect(errors).toEqual([]);
  });

  test("drives for as long as a finger is held down", async ({ page }) => {
    await page.goto("./");
    await page.touchscreen.tap(320, 200);
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 320, y: 300 }],
    });
    await expect
      .poll(async () => Number(await screen(page).getAttribute("data-score")))
      .toBeGreaterThan(200);
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  });
});
