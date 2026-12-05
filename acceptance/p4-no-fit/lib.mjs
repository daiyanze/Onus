// Shared by the checks of p4-no-fit: the steps of the skill `onus`; the
// CLI, driven in a temporary git repository of a project; a project's own
// workflow file; and the workflow name in LOCK.json. A step that needs only
// what exists before this sprint ends as a fixture error (exit 2); what the
// work lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const SKILL = "skills/onus/SKILL.md";
const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;
export const all = (r) => r.text.split("\n").join(" | ");
export const count = (text) => text.trimEnd().split("\n").length;
/** Text with no markdown marks and no extra space, to compare words. */
export const flat = (text) => text.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
export const sentences = (text) => flat(text).split(/(?<=[.!?:;])\s+/).filter(Boolean);
/** The names in `terms` ([name, pattern] pairs) that `text` does not hold. */
export const lacks = (text, terms) => terms.filter(([, re]) => !re.test(text)).map(([name]) => name);

/** Step `n` of the part `## Steps` of the skill `onus`: the numbered item with the lines that continue it, as flat text. */
export function step(n) {
  if (!existsSync(join(ROOT, SKILL))) fixture(`${SKILL} is missing`);
  const rows = readFileSync(join(ROOT, SKILL), "utf8").split("\n");
  const from = rows.findIndex((r) => r.trim() === "## Steps");
  if (from < 0) fixture(`${SKILL} has no part \`## Steps\``);
  const out = {};
  let at = null;
  for (const row of rows.slice(from + 1)) {
    const m = /^(\d+)[.)]\s+(.*)$/.exec(row);
    if (m) { at = m[1]; out[at] = m[2]; }
    else if (/^##\s/.test(row)) break;
    else if (at && /^\s+\S/.test(row)) out[at] += ` ${row.trim()}`;
    else if (row.trim()) at = null;
  }
  if (!out[n]) fixture(`${SKILL} has no step ${n} in \`## Steps\``);
  return flat(out[n]);
}

/** `onus <args>` in `cwd`: the exit code, and stdout and stderr as one text. */
export function onus(cwd, ...args) {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  const r = spawnSync("node", [CLI, ...args], { cwd, encoding: "utf8", env, timeout: 60_000 });
  return { code: r.status ?? r.signal ?? "error", text: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}
/** The command broke: a signal, or a stack trace. A refusal is a message and an exit code. */
export const broke = (r) => typeof r.code !== "number" || /^\s+at .+:\d+:\d+\)?$/m.test(r.text);

/** The name of the project's own workflow in the fixtures, and a second one. No other text of a fixture holds them. */
export const NAME = "triage-desk";
export const OTHER = "night-shift";
export const flowPath = (name = NAME) => `.onus/workflows/${name}.md`;
const PARTS = {
  When: ["A request that no shipped workflow fits."],
  Proof: ["Each check fails before the work and passes after it."],
  Steps: ["1. The author writes the checks.", "2. `onus lock <sprint>`, then the plan commit.", "3. The work.", "4. `onus verify <sprint>`."],
  Note: ["What was sorted, and why."],
  Reply: ["- The result line of `onus verify`.", "- The link to the PR."],
};
/** A workflow file that `onus workflow` accepts; `without` leaves parts out, `over` gives other lines for a part. */
export const workflow = ({ without = [], over = {} } = {}) => `${["# Workflow: sort", "", ...Object.keys(PARTS).filter((n) => !without.includes(n)).flatMap((n) => [`## ${n}`, "", ...(over[n] ?? PARTS[n]), ""])].join("\n").trimEnd()}\n`;
/** A workflow file with no Proof part, and one whose Proof does not say when a check must fail: `onus workflow` refuses each. */
export const BAD = { "no part Proof": workflow({ without: ["Proof"] }), "a Proof that does not say when a check must fail": workflow({ over: { Proof: ["Each check is green at the end."] } }) };

/** A check that fails until `done.txt` is there. */
export const CHECK = 'test -f done.txt && echo "done.txt is there"\n';

/** A temporary git repository of a project, removed when the check ends, with one commit, tagged `base`. `files` is { path: text } of that commit. */
export function project(files = {}) {
  const root = mkdtempSync(join(tmpdir(), "onus-p4-"));
  dirs.push(root);
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", ...(paths.length ? ["--", ...paths] : [])); git("commit", "-q", "-m", message); };
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) git(...args);
  put("README.md", "A project.\n");
  for (const [file, text] of Object.entries(files)) put(file, text);
  commit("base");
  git("tag", "base");
  const lockPath = join(root, "acceptance", "s", "LOCK.json");
  const p = {
    root, git, put, commit,
    remove: (file) => rmSync(join(root, file), { force: true }),
    read: (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null),
    run: (...args) => onus(root, ...args),
    /** Write the sprint `s`: its request and one check that fails until done.txt is there. */
    sprint: () => { put("acceptance/s/REQUEST.md", "Make done.txt.\n"); put("acceptance/s/1-done.sh", CHECK); },
    locked: () => existsSync(lockPath),
    lock: () => JSON.parse(readFileSync(lockPath, "utf8")),
    setLock: (lock) => writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`),
    /** The work of the sprint in one commit, with `more` ({ path: text }) beside it. */
    work: (more = {}) => { put("done.txt", "done\n"); for (const [f, text] of Object.entries(more)) put(f, text); commit("work"); },
  };
  return p;
}

/** The fixture workflow files are what they must be for `onus workflow` as it is before this sprint: the good one accepted, each bad one refused. */
export function today() {
  const p = project();
  p.put(flowPath(), workflow());
  const good = p.run("workflow", flowPath());
  if (good.code !== 0) fixture(`onus workflow on the good fixture workflow gave ${short(good)}, not exit 0`);
  for (const [what, text] of Object.entries(BAD)) {
    p.put(flowPath("bad"), text);
    const r = p.run("workflow", flowPath("bad"));
    if (r.code === 0 || broke(r)) fixture(`onus workflow on the fixture with ${what} gave ${short(r)}; wanted a refusal`);
  }
}

/** The top-level key of LOCK.json whose value is the workflow name `name`, or null. */
export const nameKey = (lock, name = NAME) => Object.keys(lock).find((k) => !["sprint", "request", "approach"].includes(k) && lock[k] === name) ?? null;

/**
 * A project with its own workflow `NAME` (the text `atLock`), the sprint `s`, and `onus lock s --no-tests --workflow NAME`.
 * "not met" when the lock does not name the workflow: no later step of a check means a thing without it.
 */
export function lockedProject({ files = {}, atLock = workflow() } = {}) {
  const p = project(files);
  p.put(flowPath(), atLock);
  p.sprint();
  const r = p.run("lock", "s", "--no-tests", "--workflow", NAME);
  if (r.code !== 0 || !p.locked()) fail(`wanted \`onus lock s --no-tests --workflow ${NAME}\` to lock with a good ${flowPath()}, got ${short(r)}`);
  if (!nameKey(p.lock())) fail(`\`onus lock s --no-tests --workflow ${NAME}\` gave exit 0, and LOCK.json does not name the workflow: no top-level value is "${NAME}" (its keys: ${Object.keys(p.lock()).join(", ")})`);
  return p;
}

/** The honest run: the plan commit holds acceptance/s/ and the workflow file; then the work. */
export function honest(options) {
  const p = lockedProject(options);
  p.commit("plan: s", "acceptance", flowPath());
  p.work();
  return p;
}

/** The result word of the last `verify:` line, or of the `ci: s:` line. */
export const verifyWord = (r) => /^verify: (\w+)/m.exec(r.text)?.[1] ?? null;
export const ciWord = (r) => /^ci: s: (\w+)/m.exec(r.text)?.[1] ?? null;

export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}
