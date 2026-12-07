// Shared by the checks of m1-replay. It reads notes/M1-replay.md and the
// facts that git gives fast: no replay and no test suite runs here.
// Exit 1: the work is not met. Exit 2: a fixture error (git or history).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

export const NOTE = "notes/M1-replay.md";
export const SPRINT = "m1-replay";
// The history when the request was made: plan revision 12, merged (#345).
export const ASKED_AT = "88dfa61";
export const BASE = "origin/sprint/M1";
export const RESULTS = ["red", "green", "could not run"];

export const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
export const fixture = (m) => { console.error(`fixture: ${m}`); process.exit(2); };

export function git(...args) {
  const r = spawnSync("git", args, { encoding: "utf8", maxBuffer: 64 << 20 });
  return r.status === 0 ? r.stdout : null;
}

/** Each sprint in the history of `ref`: its evidence file first added in a commit that holds its LOCK.json. */
export function sprints(ref) {
  const log = git("log", ref, "--diff-filter=A", "--reverse", "--format=C%H", "--name-only", "--", "evidence/*.md");
  if (log === null) fixture(`git log of ${ref} failed`);
  const out = new Map();
  let commit = null;
  for (const line of log.split("\n")) {
    if (line.startsWith("C")) { commit = line.slice(1); continue; }
    const m = /^evidence\/([^/]+)\.md$/.exec(line.trim());
    if (!m || out.has(m[1]) || m[1] === SPRINT) continue;
    const lock = git("show", `${commit}:acceptance/${m[1]}/LOCK.json`);
    if (lock === null) continue;
    let tests = null;
    try { tests = JSON.parse(lock).tests ?? null; } catch { tests = null; }
    out.set(m[1], { commit, tests });
  }
  return out;
}

export function note() {
  if (!existsSync(NOTE)) fail(`${NOTE} is not there`);
  return readFileSync(NOTE, "utf8");
}

const countLine = (l) => /^[\s>*_|#-]*(sprints|red|green|could not run|minutes)[\s*_)]*:/i.test(l);

/** The count lines: `<label>: <number>` (Markdown marks allowed around the label). */
export function counts(text) {
  const c = {};
  for (const l of text.split("\n")) {
    const m = /^[\s>*_|#-]*(sprints|red|green|could not run|minutes)[\s*_)]*:[\s*_]*(\d+(?:\.\d+)?)/i.exec(l);
    if (m && !(m[1].toLowerCase() in c)) c[m[1].toLowerCase()] = Number(m[2]);
  }
  return c;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** For each name: the distinct result words on the lines that name it (count lines left out), and those lines. */
export function perSprint(text, names) {
  const lines = text.split("\n").filter((l) => !countLine(l));
  const out = new Map();
  for (const n of names) {
    const re = new RegExp(`(^|[^\\w-])${esc(n)}($|[^\\w-])`);
    const own = lines.filter((l) => re.test(l));
    const words = new Set();
    for (const l of own) {
      const low = l.toLowerCase();
      if (/could not run/.test(low)) words.add("could not run");
      else for (const w of ["red", "green"]) if (new RegExp(`\\b${w}\\b`).test(low)) words.add(w);
    }
    out.set(n, { words: [...words], lines: own });
  }
  return out;
}

