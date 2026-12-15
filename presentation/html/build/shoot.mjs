// Screenshots of slides with headless Chrome.
// usage: node shoot.mjs <version> <outdir> [slides e.g. 1-35] [mode static|show] [extra hash step]
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const CHROME = "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe";
const [version, out, range = "1-35", mode = "static", wait = "3000"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [a, b] = range.split("-").map(Number);
const page = pathToFileURL(resolve(here, "..", version, "index.html")).href;
for (let n = a; n <= (b || a); n++) {
  const file = resolve(out, `slide-${String(n).padStart(2, "0")}.png`);
  const url = `${page}?mode=${mode}#/${n}${mode === "show" ? "" : ""}`;
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1920,1080",
    `--virtual-time-budget=${wait}`, `--user-data-dir=D:\\sabtou-html-tools\\chrome-profile`, `--screenshot=${file}`, url], { stdio: "ignore" });
}
console.log("done", a, "to", b || a);
