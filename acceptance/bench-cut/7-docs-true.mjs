// level: structure
// bench/README.md, AGENTS.md and VALIDATION.md do not say that a removed
// thing is there. A text check:
// - each relative link of the three files leads to a file or folder that exists;
// - a path of bench/ in backticks that does not exist stands only in a
//   paragraph, list item or table row that says it is gone (removed, no
//   longer, was in, until, ...);
// - in bench/README.md, a removed checkpoint or theme in backticks (`cp1`,
//   `cp2-buggy`, `cp2-clean`, `t0`, `t1`) stands only in such a part, and no
//   command (in a code block or in backticks) gives one to `--checkpoints`.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { GONE, REMOVED_NAMES, REMOVED_PATHS, ROOT, check, fail, read } from "./lib.mjs";

const FILES = ["bench/README.md", "AGENTS.md", "VALIDATION.md"];
const under = (rel) => REMOVED_PATHS.some((p) => rel.replace(/\/$/, "") === p || rel.startsWith(`${p}/`));
const names = (n) => new RegExp(`(?<![\\w-])${n}(?![\\w-])`);

/** The parts of a Markdown text: paragraphs, list items, table rows and headings, each as one string; code blocks apart. */
function parts(text) {
  const out = [];
  const code = [];
  let cur = null;
  let fence = false;
  for (const line of text.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; cur = null; continue; }
    if (fence) { code.push(line); continue; }
    if (!line.trim()) { cur = null; continue; }
    if (cur === null || /^\s*(\||[-*+] |\d+\. |#)/.test(line)) { cur = { text: line }; out.push(cur); } else cur.text += `\n${line}`;
  }
  return { parts: out.map((p) => p.text), code };
}
const short = (s) => s.replace(/\s+/g, " ").trim().slice(0, 110);

check(() => {
  const faults = [];
  let links = 0;
  let paths = 0;
  for (const file of FILES) {
    const { parts: ps, code } = parts(read(file));
    for (const p of ps) {
      for (const m of p.matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1].split("#")[0];
        if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
        links++;
        if (!existsSync(join(ROOT, dirname(file), decodeURI(target)))) faults.push(`${file}: the link (${m[1]}) leads nowhere`);
      }
      const gone = GONE.test(p);
      for (const m of p.matchAll(/`([^`\n]+)`/g)) {
        const span = m[1].trim();
        // A full path of bench/, or in bench/README.md a path from bench/ that is under a removed path.
        const rel = /^bench\/[\w./@+-]+$/.test(span) ? span : file === "bench/README.md" && /^[\w.@+-]+\/[\w./@+-]*$/.test(span) && under(`bench/${span}`) ? `bench/${span}` : null;
        if (rel) {
          paths++;
          if (!existsSync(join(ROOT, rel)) && !/^bench\/results-smoke\/?$/.test(rel) && !gone) faults.push(`${file}: names \`${span}\`, which does not exist, and does not say that it is gone: "${short(p)}"`);
        }
        if (file === "bench/README.md") {
          if (REMOVED_NAMES.includes(span) && !gone) faults.push(`${file}: names the removed \`${span}\` and does not say that it is gone: "${short(p)}"`);
          const cp = span.match(/--checkpoints[ =]+(\S+)/);
          if (cp && cp[1].split(",").some((c) => REMOVED_NAMES.includes(c))) faults.push(`${file}: a command gives a removed checkpoint to --checkpoints: \`${short(span)}\``);
        }
      }
    }
    for (const line of code) {
      const cp = line.match(/--checkpoints[ =]+(\S+)/);
      if (cp && cp[1].split(",").some((c) => REMOVED_NAMES.includes(c))) faults.push(`${file}: a command in a code block gives a removed checkpoint to --checkpoints: ${short(line)}`);
      if (file === "bench/README.md" && /"checkpoint":\s*"(cp1|cp2-buggy|cp2-clean|t0|t1)"/.test(line)) faults.push(`${file}: the example of a result file has a removed checkpoint: ${short(line.match(/"checkpoint":\s*"[^"]+"/)[0])}`);
    }
  }
  if (faults.length) fail(`${faults.length} places say that a removed thing is there; first: ${faults.slice(0, 3).join(" | ")}`);
  return `bench/README.md, AGENTS.md and VALIDATION.md: each of ${links} relative links leads to a path that exists, each of ${paths} paths of bench/ in backticks exists or stands where the text says it is gone, and bench/README.md names no removed checkpoint or theme as a thing to run`;
});
