// Screenshots of every step of the given slides, after each step's animation has played.
// usage: node steps.mjs <version> <outdir> <from-to> [settle ms]
// Needs puppeteer-core (installed in D:\sabtou-html-tools) and Chrome.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire("D:/sabtou-html-tools/");
const puppeteer = require("puppeteer-core");
const here = dirname(fileURLToPath(import.meta.url));
const [version, out, range = "1-22", settle = "3200"] = process.argv.slice(2);
const [a, b] = range.split("-").map(Number);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", headless: "new",
  args: ["--window-size=1920,1080", "--allow-file-access-from-files"], defaultViewport: { width: 1920, height: 1080 } });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("requestfailed", (r) => errors.push("request failed: " + r.url()));
const url = pathToFileURL(resolve(here, "..", version, "index.html")).href;
await page.goto(url + "#/" + a, { waitUntil: "load" });
await page.waitForFunction("window.__ready === true");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let n = a; n <= (b || a); n++) {
  await page.evaluate((i) => window.__deck.go(i, 0), n - 1);
  await wait(+settle);
  const steps = await page.evaluate((i) => window.__deck.steps(i), n - 1);
  await page.screenshot({ path: resolve(out, `s${String(n).padStart(2, "0")}-0.png`) });
  for (let k = 1; k <= steps; k++) {
    await page.evaluate(() => window.__deck.next());
    await wait(+settle);
    await page.screenshot({ path: resolve(out, `s${String(n).padStart(2, "0")}-${k}.png`) });
  }
  // going back one step must restore the previous state
  if (steps) { await page.evaluate(() => window.__deck.prev()); await wait(400); await page.screenshot({ path: resolve(out, `s${String(n).padStart(2, "0")}-back.png`) }); }
}
console.log(errors.length ? "ERRORS:\n" + [...new Set(errors)].join("\n") : "no errors");
await browser.close();
