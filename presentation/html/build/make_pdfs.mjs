// PDF backups: both decks (every slide in its final state) and the speech.
// usage: node make_pdfs.mjs
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "..");
const CHROME = "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe";
const pdf = (url, out) => {
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=6000", `--user-data-dir=D:\\sabtou-html-tools\\chrome-profile`, `--print-to-pdf=${out}`, url], { stdio: "ignore" });
  console.log("wrote", out);
};
pdf(pathToFileURL(resolve(root, "calm/index.html")).href + "?mode=print", resolve(root, "sabtou-defense-calm.pdf"));
pdf(pathToFileURL(resolve(root, "wow/index.html")).href + "?mode=print", resolve(root, "sabtou-defense-wow.pdf"));
pdf(pathToFileURL(resolve(root, "shared/script.html")).href, resolve(root, "sabtou-speech.pdf"));
