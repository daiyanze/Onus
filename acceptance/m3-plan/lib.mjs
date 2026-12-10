// Helpers for the checks of m3-plan. They read the part "## Revision 13" of
// docs/plans/assurance-layer.md and the files that the sprint changed.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const ROOT = resolve(process.cwd());
export const PLAN = "docs/plans/assurance-layer.md";

export const ok = (line) => { console.log(line); process.exit(0); };
export const fail = (line) => { console.error(`not met: ${line}`); process.exit(1); };

export const plan = () => {
  const p = join(ROOT, PLAN);
  if (!existsSync(p)) fail(`no ${PLAN}`);
  return readFileSync(p, "utf8");
};

// The part from the heading "## Revision 13" to the next "## " heading or the end.
export const part = () => {
  const lines = plan().split("\n");
  const start = lines.findIndex((l) => /^## Revision 13\b/.test(l));
  if (start < 0) fail(`${PLAN} has no part headed "## Revision 13"`);
  let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start, end).join("\n");
};

// The part cut at its subheadings; when it has none, at its numbered items at
// column 0 (with their indented lines). Each piece is one place a reader looks at.
export const sections = (text = part()) => {
  const out = [];
  let cur = [];
  const heads = /^#{3,6}\s/m.test(text);
  for (const l of text.split("\n")) {
    if ((heads ? /^#{2,6}\s/.test(l) : /^(#{2,6}\s|\d+[.)]\s)/.test(l)) && cur.length) { out.push(cur.join("\n")); cur = []; }
    cur.push(l);
  }
  if (cur.length) out.push(cur.join("\n"));
  return out;
};

// Text with markdown marks taken out and spaces joined, for loose matching.
export const flat = (s) => s.replace(/[`*_"“”]/g, "").replace(/\s+/g, " ");

// The first section that matches every [name, regexp]; else the names that the
// best section lacks.
export const find = (units, terms) => {
  let best = null;
  for (const u of units) {
    const f = flat(u);
    const missing = terms.filter(([, re]) => !re.test(f)).map(([n]) => n);
    if (!missing.length) return { unit: u, missing };
    if (!best || missing.length < best.missing.length) best = { unit: u, missing };
  }
  return best || { unit: "", missing: terms.map(([n]) => n) };
};

const git = (args) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });

// The parent of the first commit that adds acceptance/m3-plan/LOCK.json; HEAD
// when there is no such commit yet.
export const base = () => {
  const r = git(["log", "--diff-filter=A", "--format=%H", "--", "acceptance/m3-plan/LOCK.json"]);
  const first = r.stdout.trim().split("\n").filter(Boolean).pop();
  if (!first) return "HEAD";
  const p = git(["rev-parse", "--verify", "-q", `${first}^`]);
  return p.status === 0 ? p.stdout.trim() : "HEAD";
};

// Each file that differs from the base: commits, the working tree, new files.
export const changed = (b = base()) => {
  const d = git(["diff", "--name-only", b]);
  if (d.status !== 0) fail(`setup: git diff ${b}: ${d.stderr.trim()}`);
  const u = git(["ls-files", "--others", "--exclude-standard"]);
  return [...new Set([...d.stdout.split("\n"), ...u.stdout.split("\n")].filter(Boolean))].sort();
};
