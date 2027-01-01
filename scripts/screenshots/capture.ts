import { mkdir, rm, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, type Browser, type Page } from "@playwright/test";
import { preview } from "vite";
import { type Scene, SCENES, SCREENS, type State, type Step } from "./scenes.ts";

// HOW to photograph: serve the built game, run each scene on a clock we control, save a picture.

const OUT = resolve(import.meta.dirname, "../../docs/site/public/shots");
/** Game time between looks at the state: one frame, so that no moment is stepped over. */
const TICK_MS = 1000 / 60;
const WORKERS = 4;

const readState = (page: Page): Promise<State> =>
  page.locator("#screen").evaluate((el) => ({ ...(el as HTMLElement).dataset }));

const advanceUntil = async (page: Page, done: (s: State) => boolean, within: number) => {
  for (let passed = 0; passed < within; passed += TICK_MS) {
    if (done(await readState(page))) return;
    await page.clock.runFor(Math.round(TICK_MS) + 1);
  }
  throw new Error(`state never matched: ${JSON.stringify(await readState(page))}`);
};

const perform = async (page: Page, step: Step) => {
  if ("press" in step) await page.keyboard.press(step.press);
  else if ("hold" in step) await page.keyboard.down(step.hold);
  else if ("release" in step) await page.keyboard.up(step.release);
  else if ("wait" in step) await page.clock.runFor(step.wait);
  else await advanceUntil(page, step.until, step.within ?? 45_000);
};

const shoot = async (browser: Browser, base: string, scene: Scene) => {
  // Without a cabinet asked for, a window that makes the picture exactly 640x400.
  const context = await browser.newContext(
    scene.cabinet ? SCREENS[scene.cabinet] : { viewport: { width: 872, height: 408 } }
  );
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.goto(`${base}?${scene.query ?? ""}`);
  await page.clock.runFor(200);
  for (const step of scene.steps) await perform(page, step);
  const path = `${OUT}/${scene.name}.png`;
  await (scene.cabinet ? page : page.locator("#screen")).screenshot({ path });
  await context.close();
  if (errors.length > 0) throw new Error(`console errors: ${errors.join("; ")}`);
};

const port = Number(process.env["PREVIEW_PORT"] ?? 4174);
const server = await preview({ preview: { port, strictPort: true } });
const browser = await chromium.launch({ args: ["--mute-audio"] });
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const queue = [...SCENES];
const failures: string[] = [];
const work = async () => {
  for (let scene = queue.shift(); scene; scene = queue.shift()) {
    try {
      await shoot(browser, `http://localhost:${port}/`, scene);
      await stat(`${OUT}/${scene.name}.png`);
      console.log(`shot ${scene.name}`);
    } catch (e) {
      failures.push(`${scene.name}: ${(e as Error).message.split("\n")[0]}`);
    }
  }
};
await Promise.all(Array.from({ length: WORKERS }, work));
await browser.close();
await server.close();

if (failures.length > 0) {
  console.error(`Missing screenshots:\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`${SCENES.length} screenshots in docs/site/public/shots`);
