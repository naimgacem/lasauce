#!/usr/bin/env node
/**
 * Checks that the message catalogues agree with each other:
 *   - every key exists in every locale (and nothing extra);
 *   - each translation uses the same placeholders and rich-text tags;
 *   - every message is valid ICU syntax.
 *
 * Usage: node scripts/check-messages.mjs   (exits 1 on any problem)
 *
 * The ICU parser is the one next-intl itself depends on; if a future install
 * drops it, the parity checks still run and the syntax check is skipped.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LOCALES = ["fr", "ar", "en"];
const REFERENCE = "en";
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "messages");

let parse = null;
try {
  ({ parse } = await import("@formatjs/icu-messageformat-parser"));
} catch {
  console.warn("! ICU parser not found: syntax and placeholder checks skipped.");
}

function flatten(node, prefix = "", out = new Map()) {
  for (const [key, value] of Object.entries(node)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object") flatten(value, name, out);
    else out.set(name, String(value));
  }
  return out;
}

// Element types from the parser: 1 argument, 2 number, 3 date, 4 time,
// 5 select, 6 plural, 8 tag. Literals (0) and `#` (7) carry no name.
function argumentsOf(elements, out = new Set()) {
  for (const el of elements) {
    if ([1, 2, 3, 4].includes(el.type)) out.add(el.value);
    if (el.type === 5 || el.type === 6) {
      out.add(el.value);
      for (const option of Object.values(el.options)) argumentsOf(option.value, out);
    }
    if (el.type === 8) {
      out.add(`<${el.value}>`);
      argumentsOf(el.children, out);
    }
  }
  return out;
}

const catalogues = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    flatten(JSON.parse(readFileSync(path.join(dir, `${locale}.json`), "utf8"))),
  ]),
);

const problems = [];
const reference = catalogues[REFERENCE];

for (const locale of LOCALES) {
  const messages = catalogues[locale];
  for (const key of reference.keys()) {
    if (!messages.has(key)) problems.push(`${locale}: missing "${key}"`);
  }
  for (const key of messages.keys()) {
    if (!reference.has(key)) problems.push(`${locale}: extra "${key}" (not in ${REFERENCE})`);
  }
}

if (parse) {
  const argsByKey = new Map();
  for (const locale of LOCALES) {
    for (const [key, text] of catalogues[locale]) {
      let args;
      try {
        args = argumentsOf(parse(text));
      } catch (error) {
        problems.push(`${locale}: "${key}" is not valid ICU (${error.message})`);
        continue;
      }
      const sorted = [...args].sort().join(", ");
      if (!argsByKey.has(key)) argsByKey.set(key, new Map());
      argsByKey.get(key).set(locale, sorted);
    }
  }
  for (const [key, byLocale] of argsByKey) {
    const expected = byLocale.get(REFERENCE);
    if (expected === undefined) continue;
    for (const [locale, found] of byLocale) {
      if (found !== expected) {
        problems.push(`${locale}: "${key}" uses {${found}} but ${REFERENCE} uses {${expected}}`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error(`✗ ${problems.length} problem(s) in messages/:`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`✓ ${reference.size} keys, identical in ${LOCALES.join(", ")}.`);
