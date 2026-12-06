// Criterion 3: output-styles/onus.md names no skill and no folder that is
// gone (today: the skill `cross-examine` and the folder `.runs/`).
// What this check sees: the file is still an output style (front matter
// with "name: onus"); it names no skill of the old method (in
// bench/legacy/skills/, not in skills/) as a word, in backticks, as
// /<name>, or beside the word "skill"; it names no `.runs`; and each path
// that it names in backticks (the part before a placeholder) is in git.
import { fail, fixture, goneSkills, ok, read, tracked } from "./lib.mjs";

const F = "output-styles/onus.md";
const text = read(F);
if (!/^---\n[\s\S]*?^name:\s*onus\s*$[\s\S]*?^---$/m.test(text)) fixture(`${F} has no front matter with "name: onus"`);

const found = [];
const english = new Set(["brief", "exhibit"]); // also plain English words
for (const s of goneSkills()) {
  const e = s.replace(/-/g, "\\-");
  const re = english.has(s)
    ? new RegExp(`\`/?${e}\`|(?<![\\w./-])/${e}\\b|\\b${e}\\s+skill|skill\\s+\`?${e}\\b`, "i")
    : new RegExp(`(?<![\\w-])${e}(?![\\w-])`, "i");
  const m = text.match(re);
  if (m) found.push(`the skill ${s} ("${m[0]}")`);
}
if (/(?<![\w-])\.runs\b/.test(text)) found.push("the folder .runs/");

const files = tracked();
const dirs = new Set(files.flatMap((f) => f.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/"))));
for (const [, tok] of text.matchAll(/`([^`\s]+)`/g)) {
  if (!tok.includes("/") || /^(https?:|--?|\$|\.\/?$)/.test(tok)) continue;
  if (/^\/[\w-]+$/.test(tok)) continue; // a slash command, checked above
  let p = tok.split(/[<*{]/)[0].replace(/\/+$/, "").replace(/^\.\//, "");
  if (!tok.match(/[<*{]/) && !p.includes("/") && !tok.endsWith("/")) continue;
  if (tok.match(/[<*{]/)) p = p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : p;
  if (p && !files.includes(p) && !dirs.has(p)) found.push(`the path ${tok} (no ${p} in git)`);
}

if (found.length) fail(`${F} names what is gone: ${[...new Set(found)].join("; ")}`);
ok(`${F} names no skill of the old method, no .runs/, and no path that git does not hold`);
