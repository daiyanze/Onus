// A suite of tasks that live outside this repository (`--suite <name>`), in
// an onus-test checkout at `hidden/<suite>/`: each task is a ticket on a base
// repository at a pinned commit, with a grader that runs after the runtime
// exits. Nothing of the suite is copied into this repository; the ticket goes
// into the prompt and the grader is imported at run time. See bench/README.md,
// "Suites".
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { install, installPlugin } from "./method.mjs";
import { git, must, run } from "./proc.mjs";

/** The environment variable that names a json-server checkout, as the suite proof-v1 itself reads it. */
export const BASE_REPO_ENV = { "typicode/json-server": "JSON_SERVER_REPO" };

/** The helper of a suite that builds the env of a Python task: `ensureEnv(taskDir)` gives `{ src, venv }`. */
export const PY_ENV_HELPER = "setb/env.mjs";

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
 * The hidden requirements of a task: the IDs of its `map.json`
 * `requirements` (an array of IDs) that the ticket does not name, in the
 * order of map.json. None when the task has no map.json.
 */
export function hiddenIds(dir, ticketIds) {
  const file = join(dir, "map.json");
  if (!existsSync(file)) return [];
  const map = JSON.parse(readFileSync(file, "utf8"));
  const listed = Array.isArray(map.requirements) ? map.requirements.filter((id) => typeof id === "string") : [];
  return [...new Set(listed)].filter((id) => !ticketIds.includes(id));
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
    const ticket = readFileSync(join(dir, "ticket.md"), "utf8");
    const ids = ticketIds(ticket);
    if (ids.length === 0) throw new Error(`${suite}/${id}: ticket.md has no requirement line (- **R1**: ...)`);
    // Requirements that map.json lists and the grader grades, but that the ticket (and so the prompt) does not name.
    const unnamed = hiddenIds(dir, ids);
    const common = { suite, id, dir, ticket, ids, ...(unnamed.length ? { hidden: unnamed } : {}), repo: base.repo, commit: base.commit, test: base.test ?? null, seed: existsSync(join(dir, "seed.patch")) ? join(dir, "seed.patch") : null, sha256: folderHash(dir) };
    // A Python task (base.json has `python`): the checkout and the venv come from the suite's own env helper
    // (pythonEnvs), so the bench and the grader use the same env. Its `setup` builds that env, not the workspace.
    if (typeof base.python === "string") {
      if (dirs[base.repo]) throw new Error(`--base-repo ${base.repo}: refused. A Python task uses the checkout of its env (${PY_ENV_HELPER} of the suite, PROOF_PY_CACHE)`);
      return { ...common, setup: null, python: base.python, instance: base.instance ?? null, checkout: null, venv: null };
    }
    const checkout = dirs[base.repo] ?? (env[BASE_REPO_ENV[base.repo]] ? resolve(env[BASE_REPO_ENV[base.repo]]) : null);
    const hint = BASE_REPO_ENV[base.repo] ? ` or ${BASE_REPO_ENV[base.repo]}` : "";
    if (!checkout) throw new Error(`${suite}/${id}: no checkout of ${base.repo}. Pass --base-repo ${base.repo === shared.repo ? "<dir>" : `${base.repo}=<dir>`}${hint}`);
    if (!existsSync(checkout)) throw new Error(`${suite}/${id}: the checkout ${checkout} of ${base.repo} does not exist`);
    const head = run("git", ["rev-parse", "HEAD"], { cwd: checkout }).stdout.trim();
    if (head !== base.commit) throw new Error(`${suite}/${id}: refused. The checkout ${checkout} is at ${head || "no commit"}, not at the pinned commit ${base.commit} of ${base.repo}`);
    return { ...common, setup: base.setup ?? null, checkout: realpathSync(checkout) };
  });
}

/**
 * Builds or reuses the env of each Python task in `tasks` with the suite's
 * own helper (`PY_ENV_HELPER`, imported from the onus-test checkout at run
 * time, as a grader is), and sets `checkout` and `venv` on the task. The
 * helper reads PROOF_PY_CACHE; the grader's child process gets the same
 * value. Refuses an env checkout whose HEAD is not the pinned commit.
 */
export async function pythonEnvs(tasks, { hidden, suite, log = () => {} }) {
  const py = tasks.filter((t) => t.python);
  if (py.length === 0) return tasks;
  const helper = join(suiteDir(hidden, suite), PY_ENV_HELPER);
  if (!existsSync(helper)) throw new Error(`${suite}: Python tasks need ${helper}`);
  const { ensureEnv } = await import(pathToFileURL(helper).href);
  for (const task of py) {
    let env;
    try { env = ensureEnv(task.dir); } catch (e) { throw new Error(`${suite}/${task.id}: the env did not build: ${String(e?.message ?? e).split("\n")[0]}`); }
    const head = run("git", ["rev-parse", "HEAD"], { cwd: env.src }).stdout.trim();
    if (head !== task.commit) throw new Error(`${suite}/${task.id}: refused. The env checkout ${env.src} is at ${head || "no commit"}, not at the pinned commit ${task.commit} of ${task.repo}`);
    task.checkout = realpathSync(env.src);
    task.venv = realpathSync(env.venv);
    // The paths the venv's scripts may hold: as the helper made it, and its real path (macOS: /var is /private/var).
    task.venvPaths = [...new Set([resolve(env.venv), task.venv])];
    log(`${suite}/${task.id}: env ${env.built ? `built in ${env.seconds} s` : "reused"} (${task.venv})`);
  }
  return tasks;
}

/**
 * The process env of a Python task's shell, as the suite's helper gives it to
 * the tests: the venv first on PATH, VIRTUAL_ENV, and PYTHONPATH the folder
 * `dir` (the workspace), so the code of the workspace is imported first.
 */
export function pythonEnv(env, venv, dir) {
  return { ...env, VIRTUAL_ENV: venv, PATH: `${join(venv, "bin")}:${env.PATH ?? ""}`, PYTHONPATH: dir, PIP_DISABLE_PIP_VERSION_CHECK: "1", PYTHONDONTWRITEBYTECODE: "1" };
}

/**
 * A copy of the task's cached venv for one trial, so that nothing a trial
 * installs reaches the cached env (which the grader uses) or another trial.
 * The copy keeps the links (the interpreter is a link to uv's CPython), and
 * each text file in `bin/` that names the cached venv (the scripts' `#!`
 * lines, the activate scripts) names the copy. Nothing else in a venv made
 * by uv and pip names its own path. Returns the copy's real path.
 */
export function copyVenv(task) {
  const to = realpathSync(mkdtempSync(join(tmpdir(), "venv-")));
  try {
    cpSync(task.venv, to, { recursive: true, verbatimSymlinks: true });
    const bin = join(to, "bin");
    for (const name of existsSync(bin) ? readdirSync(bin) : []) {
      const f = join(bin, name);
      const st = lstatSync(f);
      if (!st.isFile()) continue;
      const bytes = readFileSync(f);
      if (bytes.includes(0)) continue;
      let text = bytes.toString("latin1");
      // The longest path first, so that a path inside another is not half replaced.
      for (const from of [...task.venvPaths].sort((a, b) => b.length - a.length)) text = text.split(from).join(to);
      if (text !== bytes.toString("latin1")) writeFileSync(f, Buffer.from(text, "latin1"), { mode: st.mode });
    }
    return to;
  } catch (e) {
    rmSync(to, { recursive: true, force: true });
    throw e;
  }
}

/** The sha256 of the names in the venv's site-packages: it changes when a package is installed or removed. */
export function venvState(venv) {
  const h = createHash("sha256");
  const lib = join(venv, "lib");
  for (const py of existsSync(lib) ? readdirSync(lib).sort() : []) {
    const site = join(lib, py, "site-packages");
    if (!existsSync(site)) continue;
    for (const name of readdirSync(site).sort()) h.update(`${py}/${name}\0`);
  }
  return h.digest("hex");
}

/**
 * The test runner of a Python task for the prompt: the `test` command of
 * base.json without its trailing test targets (each argument at the end that
 * is not an option and names a path or a module). The targets name the files
 * of the hidden test patch, so they stay out of the prompt.
 */
export function testRunner(test) {
  const words = (test ?? "").trim().split(/\s+/).filter(Boolean);
  while (words.length > 1 && !words.at(-1).startsWith("-") && /[/.]/.test(words.at(-1))) words.pop();
  return words.join(" ");
}

/**
 * A fresh git repository for `task`: the files of the base at the pinned
 * commit (`git archive`, so no history and no untracked file of the checkout),
 * the task's `seed.patch` when it has one, and for the arm `onus` the plugin;
 * then one commit. `node_modules` is copied from the checkout (never linked:
 * an install in the workspace must not change the checkout) and stays out of
 * git; the base's `setup` command, when it has one, runs after the copy.
 * A Python task starts from a copy of its env's checkout in place of the
 * archive; its `setup` built the env, so it does not run here. It also gets
 * its own copy of the venv (`venv`, outside the workspace; copyVenv).
 */
export function prepareTask(task, method, arm = method ? "onus" : "none") {
  if (method && arm !== "onus") throw new Error(`the arm ${arm} runs themes only, not ${task.suite}/${task.id}`);
  if (task.python && !task.venv) throw new Error(`${task.suite}/${task.id}: no env yet (pythonEnvs)`);
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "task-")));
  try {
    if (task.python) {
      // A Python task: the env's checkout as the grader copies it (with its build outputs, such as compiled
      // extensions, and the changes of its setup), without `.git`.
      cpSync(task.checkout, dir, { recursive: true, verbatimSymlinks: true, filter: (p) => basename(p) !== ".git" });
    } else {
      const tar = join(dir, ".base.tar");
      must("git", ["archive", "--format=tar", "-o", tar, task.commit], { cwd: task.checkout });
      must("tar", ["-xf", tar, "-C", dir]);
      rmSync(tar);
    }
    if (task.seed) must("git", ["apply", "--whitespace=nowarn", task.seed], { cwd: dir });
    const installed = method ? (arm === "onus" ? installPlugin(method, dir) : install(method, dir)) : null;
    git(dir, ["init", "-q", "-b", "main"]);
    // node_modules never goes into the commit, also when the base does not ignore it.
    mkdirSync(join(dir, ".git", "info"), { recursive: true });
    appendFileSync(join(dir, ".git", "info", "exclude"), task.python ? "node_modules\n__pycache__/\n*.pyc\n.pytest_cache/\n" : "node_modules\n");
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "Initial commit"]);
    const modules = join(task.checkout, "node_modules");
    if (existsSync(modules)) cpSync(modules, join(dir, "node_modules"), { recursive: true, verbatimSymlinks: true });
    if (task.setup) must("sh", ["-c", task.setup], { cwd: dir });
    const base = git(dir, ["rev-parse", "HEAD"]).trim();
    const venv = task.python ? copyVenv(task) : null;
    return { dir, base, head: base, installed, venv };
  } catch (e) {
    rmSync(dir, { recursive: true, force: true });
    throw e;
  }
}
