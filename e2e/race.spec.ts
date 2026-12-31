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
  await expect(page.getByRole("link", { name: "How to play" })).toHaveAttribute("href", "docs/");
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
  await page.clock.runFor(45_000);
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

test("takes the fork you steer to, and rides a loop", async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await page.goto("./?course=redrock&autopilot=ll");
  await page.clock.runFor(200);
  await page.keyboard.press("Enter");
  // Up to the second fork's loop, a second at a time.
  const ridden = async () => {
    await page.clock.runFor(100);
    return (await screen(page).getAttribute("data-loop")) !== "";
  };
  await expect.poll(ridden, { timeout: 90_000, intervals: [1] }).toBe(true);
  await expect(screen(page)).toHaveAttribute("data-fork", /^1 left /);
  await expect(page.getByRole("link", { name: "How to play" })).toBeHidden();
  expect(errors).toEqual([]);
});

const centre = async (page: Page, name: string) => {
  const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });
  const tap = async (page: Page, name: string) => {
    const { x, y } = await centre(page, name);
    await page.touchscreen.tap(x, y);
  };

  test("chooses, races, pauses, restarts and quits with the cabinet controls", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("./");
    await expect(screen(page)).toHaveAttribute("data-mode", "title");
    await tap(page, "Next course");
    await expect(screen(page)).toHaveAttribute("data-course", "redrock");
    await tap(page, "Previous course");
    await expect(screen(page)).toHaveAttribute("data-course", "saltpan");
    await tap(page, "Start race");
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    await page.touchscreen.tap(422, 100);
    await tap(page, "Pause");
    await expect(screen(page)).toHaveAttribute("data-mode", "paused");
    await tap(page, "Restart race");
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    await tap(page, "Pause");
    await tap(page, "Resume race");
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    await tap(page, "Pause");
    await tap(page, "Quit to courses");
    await expect(screen(page)).toHaveAttribute("data-mode", "title");
    await tap(page, "Sound");
    await expect(page.locator("#sound")).toHaveAttribute("aria-pressed", "false");
    expect(errors).toEqual([]);
  });

  test("drives, steers and brakes with several fingers at once", async ({ page }) => {
    await page.goto("./");
    await tap(page, "Start race");
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    const lit = (pad: string) => page.locator(`[data-pad="${pad}"]`);
    const at = async (name: string, id: number) => ({ ...(await centre(page, name)), id });
    const gas = await at("Go: accelerate", 1);
    const left = await at("Steer left", 2);
    const right = await at("Steer right", 2);
    const touch = await page.context().newCDPSession(page);
    const send = (
      type: "touchStart" | "touchMove" | "touchEnd",
      touchPoints: { x: number; y: number; id: number }[]
    ) => touch.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [gas]);
    await expect
      .poll(async () => Number(await screen(page).getAttribute("data-score")))
      .toBeGreaterThan(100);
    await send("touchStart", [gas, left]);
    await expect(lit("gas")).toHaveAttribute("data-lit", "true");
    await expect(lit("left")).toHaveAttribute("data-lit", "true");
    await send("touchMove", [gas, right]);
    await expect(lit("right")).toHaveAttribute("data-lit", "true");
    await expect(lit("left")).toHaveAttribute("data-lit", "false");
    await send("touchEnd", []);
    await expect(lit("gas")).toHaveAttribute("data-lit", "false");
    await expect(lit("right")).toHaveAttribute("data-lit", "false");
  });

  test("answers a button while another finger holds a pedal", async ({ page }) => {
    await page.goto("./");
    await tap(page, "Start race");
    await expect(screen(page)).toHaveAttribute("data-mode", "racing");
    const gas = { ...(await centre(page, "Go: accelerate")), id: 1 };
    const pause = { ...(await centre(page, "Pause")), id: 2 };
    const touch = await page.context().newCDPSession(page);
    const send = (
      type: "touchStart" | "touchMove" | "touchEnd",
      touchPoints: { x: number; y: number; id: number }[]
    ) => touch.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [gas]);
    await send("touchMove", [gas, pause]);
    // Lifting the second finger only: the pedal stays down.
    await send("touchEnd", [pause]);
    await expect(screen(page)).toHaveAttribute("data-mode", "paused");
  });
});

test("works the cabinet buttons from the keyboard", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Next course" }).press("Enter");
  await expect(screen(page)).toHaveAttribute("data-course", "redrock");
  await page.getByRole("button", { name: "Start race", exact: true }).press("Enter");
  await expect(screen(page)).toHaveAttribute("data-mode", "racing");
  const gas = page.getByRole("button", { name: "Go: accelerate" });
  await gas.focus();
  await page.keyboard.down("Space");
  await expect(gas).toHaveAttribute("data-lit", "true");
  await page.keyboard.up("Space");
  await expect(gas).toHaveAttribute("data-lit", "false");
  await page.getByRole("button", { name: "Pause", exact: true }).press("Space");
  await expect(screen(page)).toHaveAttribute("data-mode", "paused");
  await page.getByRole("button", { name: "Restart race" }).press("Enter");
  await expect(screen(page)).toHaveAttribute("data-mode", "racing");
});

const SIZES = [
  [320, 568],
  [390, 844],
  [568, 320],
  [844, 390],
  [1440, 900],
] as const;

for (const [width, height] of SIZES) {
  test(`fits controls of at least 44px around the screen at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./?autopilot");
    await page.keyboard.press("Enter");
    await page.keyboard.press("p");
    await expect(screen(page)).toHaveAttribute("data-mode", "paused");
    const picture = (await screen(page).boundingBox())!;
    const buttons = await page.locator("button:visible").all();
    expect(buttons.length).toBe(8);
    for (const button of buttons) {
      const b = (await button.boundingBox())!;
      expect(b.width).toBeGreaterThanOrEqual(44);
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
      expect(b.y + b.height).toBeLessThanOrEqual(height);
      const apart =
        b.x >= picture.x + picture.width ||
        b.x + b.width <= picture.x ||
        b.y >= picture.y + picture.height ||
        b.y + b.height <= picture.y;
      expect(apart).toBe(true);
    }
  });
}
