// Shared by the checks of p1-call: the CLI, driven in a temporary git
// repository, and the numbered steps of skills/onus/SKILL.md. A step that
// needs only what exists before this sprint ends as a fixture error (exit 2);
// what the work lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };
export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;

/** `onus <args>` in `cwd`: the exit code, and stdout and stderr as one text. */
export function onus(cwd, ...args) {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  const r = spawnSync("node", [CLI, ...args], { cwd, encoding: "utf8", env, timeout: 60_000 });
  return { code: r.status ?? r.signal ?? "error", text: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

/** A temporary git repository, removed when the check ends. */
export function project() {
  const root = mkdtempSync(join(tmpdir(), "onus-p1call-"));
  dirs.push(root);
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout;
  };
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) git(...args);
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  put("README.md", "A small project.\n");
  commit("start");
  return { root, put, read, commit, git, onus: (...args) => onus(root, ...args) };
}

/** A sprint whose one check passes when done.txt is there. */
export function sprint(p, name) {
  p.put(`acceptance/${name}/REQUEST.md`, "Write the file done.txt.\n");
  p.put(`acceptance/${name}/1-done.mjs`, 'import { existsSync } from "node:fs";\nif (!existsSync("done.txt")) { console.error("no done.txt"); process.exit(1); }\nconsole.log("done.txt is there");\n');
}

/** Lock with an approach, commit the plan, do the work, verify: LOCK.json and the evidence as text. */
export function lockAndVerify(p, name, approach) {
  sprint(p, name);
  const lock = p.onus("lock", name, "--no-tests", "--approach", approach);
  if (lock.code !== 0) fail(`\`onus lock ${name} --no-tests --approach ${approach}\`: wanted exit 0, got ${short(lock)}`);
  const lockText = p.read(`acceptance/${name}/LOCK.json`);
  if (!lockText) fail(`\`onus lock ... --approach ${approach}\` wrote no LOCK.json`);
  p.commit(`plan ${name}`);
  p.put("done.txt", "done\n");
  p.commit(`work ${name}`);
  const v = p.onus("verify", name);
  if (v.code !== 0) fail(`\`onus verify ${name}\` after the work: wanted exit 0, got ${short(v)}`);
  const evidence = p.read(`evidence/${name}.md`);
  if (!evidence) fail(`\`onus verify ${name}\` wrote no evidence/${name}.md`);
  return { lockText, evidence };
}

/** The numbered steps of skills/onus/SKILL.md, under "## Steps": { 1: text, 2: text, ... }. */
export function steps() {
  const file = join(ROOT, "skills/onus/SKILL.md");
  if (!existsSync(file)) fixture("skills/onus/SKILL.md is missing");
  const text = readFileSync(file, "utf8");
  const m = /^## Steps\s*$([\s\S]*?)(?=^## )/m.exec(text);
  if (!m) fixture("skills/onus/SKILL.md has no part ## Steps");
  const out = {};
  let n = 0;
  for (const row of m[1].split("\n")) {
    const s = /^(\d+)\.\s/.exec(row);
    if (s) { n = Number(s[1]); out[n] = ""; }
    if (n) out[n] += `${row}\n`;
  }
  for (const k of Object.keys(out)) out[k] = out[k].replace(/\s+/g, " ").trim();
  return out;
}

export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}
