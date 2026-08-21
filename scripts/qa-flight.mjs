import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

mkdirSync("/workspace/screenshots", { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto("http://127.0.0.1:8080/?qa=1", { waitUntil: "domcontentloaded", timeout: 45000 });
await page.waitForTimeout(1800);
await page.screenshot({ path: "/workspace/screenshots/flight-start.png" });

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const probe = await page.evaluate(async () => {
  const g = window.__caldera;
  const c = window.__controlsTest;
  if (!g || !c) return { ok: false, reason: "no probe" };
  if (g.getPhase() !== "playing") g.startCourse("rim");
  await new Promise((r) => setTimeout(r, 200));
  c.setSteer?.(0);
  // give it speed
  const t0 = performance.now();
  while (c.getSpeed() < 18 && performance.now() - t0 < 2500) {
    await new Promise((r) => setTimeout(r, 50));
  }
  const y0 = c.getYaw();
  const s0 = c.getSpeed();
  c.setSteer?.(1);
  await new Promise((r) => setTimeout(r, 700));
  const yA = c.getYaw();
  const rA = c.getRoll?.() ?? 0;
  c.setSteer?.(0);
  await new Promise((r) => setTimeout(r, 80));
  const y1 = c.getYaw();
  c.setSteer?.(-1);
  await new Promise((r) => setTimeout(r, 700));
  const yD = c.getYaw();
  const rD = c.getRoll?.() ?? 0;
  c.setSteer?.(0);
  return {
    ok: true,
    phase: g.getPhase(),
    speed: c.getSpeed(),
    s0,
    y0,
    yA,
    yD,
    rA,
    rD,
    dA: Math.atan2(Math.sin(yA - y0), Math.cos(yA - y0)),
    dD: Math.atan2(Math.sin(yD - y1), Math.cos(yD - y1)),
  };
});

await page.screenshot({ path: "/workspace/screenshots/flight-play.png" });

await page.evaluate(() => window.__caldera?.toTitle());
await page.waitForTimeout(400);
await page.screenshot({ path: "/workspace/screenshots/flight-title-scroll.png" });

console.log(JSON.stringify({ probe, errors, wrapHint: "dA should be > 0.05, dD < -0.05" }, null, 2));

const dA = probe?.dA ?? 0;
const dD = probe?.dD ?? 0;
const pass = probe?.ok && dA > 0.05 && dD < -0.05 && errors.length === 0;
if (!pass) {
  console.error("CONTROLS FAIL", { dA, dD, errors });
  process.exit(1);
}
console.log("CONTROLS PASS");
await browser.close();
