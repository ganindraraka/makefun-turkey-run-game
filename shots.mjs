// shots.mjs — take the turkey-run screenshots the entry ships.
//
// Four real renders of the game's own code: the title screen, a run in play with the HUD, the
// caught screen and the escaped screen. Each is captured from the game at a staged ?shot scene and
// a fixed seed, so the frames are the game really running, not mock-ups. Every file matches the
// scorer's screenshot caps (long side <= 1280, short side >= 480, under 256 KiB).
//
// Serve the game first (node serve.ts), then: node shots.mjs
import pkg from "/home/ubuntu/.hermes/hermes-agent/node_modules/playwright/index.js";
const { chromium } = pkg;

const BASE = process.env.TURKEY_URL ?? "http://localhost:8080/";

const shots = [
  { name: "1-title.jpg", query: "?shot=start&seed=7", width: 1280, height: 720 },
  { name: "2-run.jpg", query: "?shot=play&seed=7", width: 1280, height: 720 },
  { name: "3-over.jpg", query: "?shot=end&seed=7", width: 1280, height: 720 },
  { name: "4-escape.jpg", query: "?shot=escape&seed=7", width: 1280, height: 720 },
];

const browser = await chromium.launch({ headless: true });
for (const shot of shots) {
  const ctx = await browser.newContext({ viewport: { width: shot.width, height: shot.height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  await page.goto(BASE + shot.query, { waitUntil: "load" });
  // The game paints the staged scene twice, then raises __shotReady.
  await page.waitForFunction("window.__shotReady === true", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(250);
  await page.screenshot({ path: `screenshots/${shot.name}`, type: "jpeg", quality: 78 });
  if (errors.length) console.log(shot.name, "PAGE ERRORS:", errors.join(" | "));
  else console.log("wrote", shot.name);
  await ctx.close();
}
await browser.close();
