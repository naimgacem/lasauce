// Checks that every slide has one speech line per step, and times the talk at 130 words a minute.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const window = {};
const ctx = vm.createContext({ window, console });
for (const f of ["icons.js", "map.js", "slides.js", "speech.js"]) vm.runInContext(readFileSync(resolve(here, "../shared", f), "utf8"), ctx);
const WPM = 130;
let total = 0, bad = 0, bySpeaker = {};
for (const [i, s] of window.SLIDES.entries()) {
  const sp = window.SPEECH[s.id];
  const need = (s.steps || 0) + 1;
  if (!sp || sp.lines.length !== need) { console.log(`MISMATCH slide ${i + 1} ${s.id}: ${sp ? sp.lines.length : 0} lines, needs ${need}`); bad++; }
  if (s.appendix) continue;
  const words = sp.lines.join(" ").split(/\s+/).filter(Boolean).length;
  const sec = (words / WPM) * 60;
  total += sec;
  bySpeaker[sp.speaker] = (bySpeaker[sp.speaker] || 0) + sec;
  console.log(String(i + 1).padStart(2), s.id.padEnd(13), String(words).padStart(4), "words", `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`, sp.speaker);
}
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
console.log("TOTAL", fmt(total), Object.entries(bySpeaker).map(([k, v]) => `${k} ${fmt(v)}`).join(" · "));
if (bad || total > 14 * 60) { console.log(bad ? "FAIL: line counts" : "FAIL: over 14:00"); process.exit(1); }
