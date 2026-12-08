// A suite of tasks that live outside this repository (`--suite <name>`), in
// an onus-test checkout at `hidden/<suite>/`: each task is a ticket on a base
// repository at a pinned commit, with a grader that runs after the runtime
// exits. Nothing of the suite is copied into this repository; the ticket goes
// into the prompt and the grader is imported at run time. See bench/README.md,
// "Suites".
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { install, installPlugin } from "./method.mjs";
import { git, must, run } from "./proc.mjs";

/** The environment variable that names a json-server checkout, as the suite proof-v1 itself reads it. */
export const BASE_REPO_ENV = { "typicode/json-server": "JSON_SERVER_REPO" };

const ID = /^[A-Za-z0-9][\w-]*$/;

/** The folder of a suite in an onus-test checkout. */
export const suiteDir = (hidden, suite) => join(hidden, "hidden", suite);
/** The folder of one task of a suite. */
export const taskDir = (hidden, suite, id) => join(suiteDir(hidden, suite), "tasks", id);

/**
 * The sha256 of a folder: for each file, sorted by its relative path (with
 * `/`), the path, a zero byte, the bytes of the file, a zero byte. Full hex.
 */
export function folderHash(dir) {
  const files = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else files.push(relative(dir, p).split(sep).join("/"));
    }
  };
  walk(dir);
  const h = createHash("sha256");
  for (const f of files.sort()) {
    h.update(f);
    h.update("\0");
    h.update(readFileSync(join(dir, f)));
    h.update("\0");
  }
  return h.digest("hex");
}

/** Requirement IDs in the order the ticket lists them: lines that start with `- **R1**:`. */
export function ticketIds(text) {
  return [...new Set([...text.matchAll(/^- \*\*(R\d+)\*\*:/gm)].map((m) => m[1]))];
}

/**
 * `--base-repo`: one folder for the repository of the suite's `base.json`, or
 * a comma list of `owner/name=<dir>`. A repository with no folder there falls
 * back to its environment variable (`BASE_REPO_ENV`).
 */
export function parseBaseRepos(value, suiteRepo) {
  const out = {};
  if (!value) return out;
  if (!value.includes("=")) {
    out[suiteRepo] = resolve(value);
    return out;
  }
  for (const part of value.split(",").map((s) => s.trim()).filter(Boolean)) {
    const at = part.indexOf("=");
    if (at < 1) throw new Error(`--base-repo ${part}: use <dir>, or owner/name=<dir>`);
    out[part.slice(0, at)] = resolve(part.slice(at + 1));
  }
  return out;
}

/**
 * Reads and checks each task of `ids`: its ticket and grader exist, its base
 * (the suite's `base.json`, with the task's own `base.json` over it) names a
 * repository, a commit and a checkout whose HEAD is that commit. Throws with
 * the reason otherwise. Returns one entry for each task.
 */
export function loadTasks({ hidden, suite, ids, baseRepo, env = process.env }) {
  const root = suiteDir(hidden, suite);
  if (!existsSync(join(root, "base.json"))) throw new Error(`--suite ${suite}: no ${join(root, "base.json")}`);
  const shared = JSON.parse(readFileSync(join(root, "base.json"), "utf8"));
  const dirs = parseBaseRepos(baseRepo, shared.repo);
  if (ids.length === 0) throw new Error("--tasks: name one task or more");
  return ids.map((id) => {
    if (!ID.test(id)) throw new Error(`--tasks: ${id} is not a task ID`);
    const dir = taskDir(hidden, suite, id);
    for (const f of ["ticket.md", "grader.mjs"]) if (!existsSync(join(dir, f))) throw new Error(`${suite}/${id}: no ${join(dir, f)}`);
    const own = existsSync(join(dir, "base.json")) ? JSON.parse(readFileSync(join(dir, "base.json"), "utf8")) : {};
    const base = { ...shared, ...own };
    if (!base.repo || !/^[0-9a-f]{40}$/.test(base.commit ?? "")) throw new Error(`${suite}/${id}: base.json needs repo and a full commit`);
    const checkout = dirs[base.repo] ?? (env[BASE_REPO_ENV[base.repo]] ? resolve(env[BASE_REPO_ENV[base.repo]]) : null);
    const hint = BASE_REPO_ENV[base.repo] ? ` or ${BASE_REPO_ENV[base.repo]}` : "";
    if (!checkout) throw new Error(`${suite}/${id}: no checkout of ${base.repo}. Pass --base-repo ${base.repo === shared.repo ? "<dir>" : `${base.repo}=<dir>`}${hint}`);
    if (!existsSync(checkout)) throw new Error(`${suite}/${id}: the checkout ${checkout} of ${base.repo} does not exist`);
    const head = run("git", ["rev-parse", "HEAD"], { cwd: checkout }).stdout.trim();
    if (head !== base.commit) throw new Error(`${suite}/${id}: refused. The checkout ${checkout} is at ${head || "no commit"}, not at the pinned commit ${base.commit} of ${base.repo}`);
    const ticket = readFileSync(join(dir, "ticket.md"), "utf8");
    const ids = ticketIds(ticket);
    if (ids.length === 0) throw new Error(`${suite}/${id}: ticket.md has no requirement line (- **R1**: ...)`);
    return {
      suite, id, dir, ticket, ids,
      repo: base.repo, commit: base.commit, test: base.test ?? null, setup: base.setup ?? null,
      checkout: realpathSync(checkout),
      seed: existsSync(join(dir, "seed.patch")) ? join(dir, "seed.patch") : null,
      sha256: folderHash(dir),
    };
  });
}

/**
 * A fresh git repository for `task`: the files of the base at the pinned
 * commit (`git archive`, so no history and no untracked file of the checkout),
 * the task's `seed.patch` when it has one, and for the arm `onus` the plugin;
 * then one commit. `node_modules` is copied from the checkout (never linked:
 * an install in the workspace must not change the checkout) and stays out of
 * git; the base's `setup` command, when it has one, runs after the copy.
 */
export function prepareTask(task, method, arm = method ? "onus" : "none") {
  if (method && arm !== "onus") throw new Error(`the arm ${arm} runs themes only, not ${task.suite}/${task.id}`);
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "task-")));
  try {
    const tar = join(dir, ".base.tar");
    must("git", ["archive", "--format=tar", "-o", tar, task.commit], { cwd: task.checkout });
    must("tar", ["-xf", tar, "-C", dir]);
    rmSync(tar);
    if (task.seed) must("git", ["apply", "--whitespace=nowarn", task.seed], { cwd: dir });
    const installed = method ? (arm === "onus" ? installPlugin(method, dir) : install(method, dir)) : null;
    git(dir, ["init", "-q", "-b", "main"]);
    // node_modules never goes into the commit, also when the base does not ignore it.
    mkdirSync(join(dir, ".git", "info"), { recursive: true });
    appendFileSync(join(dir, ".git", "info", "exclude"), "node_modules\n");
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "Initial commit"]);
    const modules = join(task.checkout, "node_modules");
    if (existsSync(modules)) cpSync(modules, join(dir, "node_modules"), { recursive: true, verbatimSymlinks: true });
    if (task.setup) must("sh", ["-c", task.setup], { cwd: dir });
    const base = git(dir, ["rev-parse", "HEAD"]).trim();
    return { dir, base, head: base, installed };
  } catch (e) {
    rmSync(dir, { recursive: true, force: true });
    throw e;
  }
}
