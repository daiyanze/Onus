// Shared by the checks of n2-gate. No check can run GitHub Actions. This file reads the workflow files with the
// `yaml` package and runs the `run:` steps of one job in a temporary folder, as a runner would: the `${{ }}`
// expressions are evaluated from a context that the check gives (inputs, github, needs), `if:` decides each step,
// `env:`, `working-directory:` and `shell:` apply, and GITHUB_STEP_SUMMARY and GITHUB_OUTPUT are files.
// A `uses:` step does not run (a checkout only makes its folder). On the PATH, `node <...>/onus.mjs <args>` is
// recorded and does not run Onus (the other node calls run the real node); `gh`, `npm`, `npx`, `bun`, `pnpm` and
// `yarn` are recorded and do nothing. A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parse } from "yaml";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** Run a check: one line on stdout when it proved something, else what is missing. */
export async function check(body) {
  try {
    console.log(await body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

/** A temporary folder (its real path), removed when the check ends. */
export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-n2g-")));
  dirs.push(dir);
  return dir;
}

/** The text of a file of the repository under test. */
export const read = (file) => readFileSync(join(ROOT, file), "utf8");

/** A workflow file of the repository, parsed. */
export function workflow(name) {
  const file = join(ROOT, ".github", "workflows", name);
  if (!existsSync(file)) fail(`no file .github/workflows/${name}`);
  try {
    return parse(readFileSync(file, "utf8"));
  } catch (e) {
    fail(`.github/workflows/${name} is not valid YAML: ${e.message}`);
  }
}

/** The inputs of the workflow_call trigger. */
export function callInputs(wf) {
  const on = wf?.on ?? wf?.true; // YAML 1.1 reads a bare `on` as true; the yaml package (1.2) does not
  const call = on && typeof on === "object" && !Array.isArray(on) ? on.workflow_call : null;
  if (!call) fail("the workflow has no workflow_call trigger");
  return call.inputs ?? {};
}

/** The names of the jobs that a job needs. */
export const needsOf = (job) => [job?.needs ?? []].flat().map(String);

// ---------- expressions ----------

const TOKEN = /\s*(?:('(?:[^']|'')*')|(-?\d+(?:\.\d+)?)\b|(==|!=|<=|>=|&&|\|\||[!<>(),\[\]])|([A-Za-z_][\w-]*(?:\.(?:[A-Za-z_][\w-]*|\*))*))/y;

function tokens(src) {
  const out = [];
  TOKEN.lastIndex = 0;
  let at = 0;
  while (at < src.length) {
    if (/^\s*$/.test(src.slice(at))) break;
    TOKEN.lastIndex = at;
    const m = TOKEN.exec(src);
    if (!m) fixture(`cannot read the expression ${JSON.stringify(src)} at ${JSON.stringify(src.slice(at))}`);
    at = TOKEN.lastIndex;
    if (m[1] !== undefined) out.push({ t: "str", v: m[1].slice(1, -1).replace(/''/g, "'") });
    else if (m[2] !== undefined) out.push({ t: "num", v: Number(m[2]) });
    else if (m[3] !== undefined) out.push({ t: "op", v: m[3] });
    else out.push({ t: "id", v: m[4] });
  }
  return out;
}

const truthy = (v) => !(v === null || v === undefined || v === false || v === 0 || v === "" || Number.isNaN(v));
const loose = (v) => (typeof v === "string" ? v.toLowerCase() : v);
const equal = (a, b) => {
  if (typeof a === typeof b) return loose(a) === loose(b);
  const n = (x) => (typeof x === "boolean" ? Number(x) : x === null || x === undefined ? 0 : typeof x === "string" ? (x.trim() === "" ? 0 : Number(x)) : Number(x));
  return n(a) === n(b);
};
const show = (v) => (v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));

function get(obj, key) {
  if (obj === null || obj === undefined || typeof obj !== "object") return null;
  if (key in obj) return obj[key];
  const k = Object.keys(obj).find((x) => x.toLowerCase() === String(key).toLowerCase());
  return k === undefined ? null : obj[k];
}

/** Evaluate one expression (the text inside `${{ }}`, or an `if:`) in the context `ctx`. */
export function evaluate(src, ctx) {
  const ts = tokens(src);
  let i = 0;
  const peek = () => ts[i];
  const take = (v) => { if (ts[i]?.v !== v) fixture(`expected ${v} in ${JSON.stringify(src)}`); i++; };
  const fns = {
    always: () => true,
    success: () => !ctx.failed,
    failure: () => !!ctx.failed,
    cancelled: () => false,
    contains: (a, b) => (Array.isArray(a) ? a.some((x) => equal(x, b)) : show(a).toLowerCase().includes(show(b).toLowerCase())),
    startswith: (a, b) => show(a).toLowerCase().startsWith(show(b).toLowerCase()),
    endswith: (a, b) => show(a).toLowerCase().endsWith(show(b).toLowerCase()),
    format: (f, ...a) => show(f).replace(/\{(\d+)\}/g, (_, n) => show(a[Number(n)])),
    tojson: (a) => JSON.stringify(a, null, 2),
    fromjson: (a) => JSON.parse(show(a)),
  };
  const primary = () => {
    const tk = ts[i++];
    if (!tk) fixture(`the expression ${JSON.stringify(src)} ends too soon`);
    if (tk.t === "str" || tk.t === "num") return tk.v;
    if (tk.t === "op" && tk.v === "(") { const v = or(); take(")"); return v; }
    if (tk.t === "op" && tk.v === "!") return !truthy(primary());
    if (tk.t !== "id") fixture(`unexpected ${tk.v} in ${JSON.stringify(src)}`);
    if (tk.v === "true") return true;
    if (tk.v === "false") return false;
    if (tk.v === "null") return null;
    if (peek()?.v === "(") {
      const fn = fns[tk.v.toLowerCase()];
      if (!fn) fixture(`the function ${tk.v}() is not known to this check`);
      i++;
      const args = [];
      while (peek()?.v !== ")") { args.push(or()); if (peek()?.v === ",") i++; }
      take(")");
      return fn(...args);
    }
    let v = tk.v.split(".").reduce((o, k, n) => (n === 0 ? get(ctx, k) : get(o, k)), null);
    while (peek()?.v === "[") { i++; const k = or(); take("]"); v = get(v, k); }
    return v;
  };
  const cmp = () => {
    let a = primary();
    while (["==", "!=", "<", ">", "<=", ">="].includes(peek()?.v)) {
      const op = ts[i++].v, b = primary();
      a = op === "==" ? equal(a, b) : op === "!=" ? !equal(a, b) : op === "<" ? a < b : op === ">" ? a > b : op === "<=" ? a <= b : a >= b;
    }
    return a;
  };
  const and = () => { let a = cmp(); while (peek()?.v === "&&") { i++; const b = cmp(); a = truthy(a) ? b : a; } return a; };
  const or = () => { let a = and(); while (peek()?.v === "||") { i++; const b = and(); a = truthy(a) ? a : b; } return a; };
  const v = or();
  if (i !== ts.length) fixture(`cannot read the rest of the expression ${JSON.stringify(src)}`);
  return v;
}

/** A value of the workflow with each `${{ }}` replaced. */
export function render(value, ctx) {
  if (typeof value !== "string") return value;
  const whole = /^\s*\$\{\{([\s\S]*?)\}\}\s*$/.exec(value);
  if (whole) return evaluate(whole[1], ctx);
  return value.replace(/\$\{\{([\s\S]*?)\}\}/g, (_, e) => show(evaluate(e, ctx)));
}

/** An `if:` value: true when the step or the job runs. Without a status function it is `success() && (...)`. */
export function condition(value, ctx) {
  if (value === undefined || value === null) return !ctx.failed;
  if (typeof value === "boolean") return value && !ctx.failed;
  const src = String(value).trim().replace(/^\$\{\{([\s\S]*)\}\}$/, "$1");
  const v = truthy(evaluate(src, ctx));
  return /\b(always|success|failure|cancelled)\s*\(/i.test(src) ? v : v && !ctx.failed;
}

// ---------- the job runner ----------

const RECORD = `
import { appendFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const args = process.argv.slice(2);
const at = args.findIndex((a) => !a.startsWith("-") && /onus\\.mjs$/.test(a));
if (at < 0) {
  const r = spawnSync(process.env.REAL_NODE, args, { stdio: "inherit" });
  process.exit(r.status ?? 1);
}
const onus = args.slice(at + 1);
appendFileSync(process.env.FAKE_LOG, JSON.stringify({ tool: "onus", args: onus, cwd: process.cwd(), onusRoot: process.env.ONUS_ROOT ?? null }) + "\\n");
const command = onus.find((a) => !a.startsWith("-")) ?? "";
if (command === "probe") console.log(process.env.FAKE_PROBE_OUT);
if (command === "ci") console.log("onus ci: pass");
process.exit(Number(process.env["FAKE_EXIT_" + command.toUpperCase()] ?? 0));
`;

/** The context of a pull_request_target run of the PR number 7 from the same repository, base ref `base`. */
export function prContext(base = "sprint/zz9") {
  return {
    repository: "owner/repo",
    event_name: "pull_request_target",
    token: "token-not-used",
    ref: `refs/heads/${base}`,
    event: { pull_request: { number: 7, base: { ref: base, sha: "b".repeat(40) }, head: { ref: "onus/zz9", sha: "c".repeat(40), repo: { full_name: "owner/repo" } } } },
  };
}

export const PROBE_OUT = "onus probe: zz9 - 1 file that no check depends on: marker-7f3a.txt";

/**
 * Run the job `name` of the workflow `wf`, called with `inputs` (the defaults of workflow_call fill the rest).
 * Returns { runs, steps, calls, summary, log, result, job }. `calls` are the recorded `onus.mjs` calls.
 */
export function runJob(wf, name, { inputs = {}, github = prContext(), needs = {}, exits = {}, extraEnv = {} } = {}) {
  const job = wf?.jobs?.[name];
  if (!job) fail(`the workflow has no job ${name}`);
  const defaults = Object.fromEntries(Object.entries(callInputs(wf)).map(([k, v]) => [k, v?.default ?? (v?.type === "boolean" ? false : v?.type === "number" ? 0 : "")]));
  const ctx = { inputs: { ...defaults, ...inputs }, github, needs, steps: {}, env: {}, vars: {}, secrets: {}, runner: { os: "Linux", temp: "" }, job: {}, matrix: {}, strategy: {}, failed: false };
  if (job["runs-on"] === undefined) fixture(`the job ${name} has no runs-on (a call of another workflow is not run by this check)`);
  const ws = tmp(), bin = tmp(), temp = tmp();
  const log = join(temp, "log.jsonl"), summary = join(temp, "summary.md"), tools = join(temp, "tools.log");
  writeFileSync(log, ""); writeFileSync(summary, ""); writeFileSync(tools, "");
  const record = join(temp, "record.mjs");
  writeFileSync(record, RECORD);
  const put = (tool, body) => { const f = join(bin, tool); writeFileSync(f, `#!/bin/sh\n${body}\n`); chmodSync(f, 0o755); };
  put("node", `exec "$REAL_NODE" "${record}" "$@"`);
  for (const tool of ["gh", "npm", "npx", "bun", "pnpm", "yarn"]) put(tool, `echo "${tool} $*" >> "${tools}"\nexit 0`);
  ctx.runner.temp = temp;
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GITHUB_") && !k.startsWith("ONUS_") && !k.startsWith("GIT_") && !k.startsWith("NODE_TEST") && !k.startsWith("FAKE_")));
  const exitEnv = Object.fromEntries(Object.entries(exits).map(([k, v]) => [`FAKE_EXIT_${k.toUpperCase()}`, String(v)]));
  const runEnv = { ...base, ...extraEnv, ...exitEnv, PATH: `${bin}:${process.env.PATH}`, REAL_NODE: process.execPath, FAKE_LOG: log, FAKE_PROBE_OUT: PROBE_OUT, GITHUB_WORKSPACE: ws, GITHUB_STEP_SUMMARY: summary, RUNNER_TEMP: temp, CI: "true", GITHUB_ACTIONS: "true" };
  const out = { runs: false, steps: [], calls: [], summary: "", tools: [], result: "skipped", job };
  if (!condition(job.if, ctx)) return out;
  out.runs = true;
  const envOf = (...maps) => Object.fromEntries(maps.flatMap((m) => Object.entries(m ?? {})).map(([k, v]) => [k, show(render(v, ctx))]));
  ctx.env = envOf(wf.env, job.env);
  const runDefaults = { ...(wf.defaults?.run ?? {}), ...(job.defaults?.run ?? {}) };
  let added = {};
  for (const [n, step] of (job.steps ?? []).entries()) {
    const label = step.name ?? step.id ?? step.uses ?? `step ${n + 1}`;
    if (!condition(step.if, ctx)) { out.steps.push({ label, ran: false }); continue; }
    if (step.uses) {
      if (/actions\/checkout/.test(step.uses)) mkdirSync(join(ws, show(render(step.with?.path ?? "", ctx))), { recursive: true });
      out.steps.push({ label, ran: true, uses: step.uses });
      continue;
    }
    if (step.run === undefined) continue;
    const env = { ...ctx.env, ...added, ...envOf(step.env) };
    const stepCtx = { ...ctx, env };
    const script = show(render(String(step.run), stepCtx));
    const wd = join(ws, show(render(step["working-directory"] ?? runDefaults["working-directory"] ?? "", stepCtx)));
    mkdirSync(wd, { recursive: true });
    const shell = show(render(step.shell ?? runDefaults.shell ?? "", stepCtx));
    const file = join(temp, `step-${n}.sh`);
    writeFileSync(file, script);
    const output = join(temp, `out-${n}`), envFile = join(temp, `env-${n}`);
    writeFileSync(output, ""); writeFileSync(envFile, "");
    const argv = shell === "bash" ? ["bash", ["--noprofile", "--norc", "-eo", "pipefail", file]] : shell === "sh" ? ["sh", ["-e", file]] : shell === "" ? ["bash", ["-e", file]] : fixture(`the shell ${shell} is not known to this check`);
    const r = spawnSync(argv[0], argv[1], { cwd: wd, encoding: "utf8", timeout: 60_000, env: { ...runEnv, ...env, GITHUB_OUTPUT: output, GITHUB_ENV: envFile } });
    const pairs = (f) => Object.fromEntries(readFileSync(f, "utf8").split("\n").map((l) => /^([^=]+)=(.*)$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));
    if (step.id) ctx.steps[step.id] = { outputs: pairs(output), outcome: r.status === 0 ? "success" : "failure", conclusion: r.status === 0 || step["continue-on-error"] ? "success" : "failure" };
    added = { ...added, ...pairs(envFile) };
    out.steps.push({ label, ran: true, exit: r.status, stdout: r.stdout, stderr: r.stderr });
    if (r.status !== 0 && !truthy(render(step["continue-on-error"] ?? false, stepCtx))) ctx.failed = true;
  }
  out.result = ctx.failed ? "failure" : "success";
  out.calls = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  out.summary = readFileSync(summary, "utf8");
  out.tools = readFileSync(tools, "utf8").split("\n").filter(Boolean);
  return out;
}

/** The value after a flag in an argument list, or null. */
export const after = (args, flag) => { const i = args.indexOf(flag); return i >= 0 && i + 1 < args.length ? args[i + 1] : null; };

/** True when `ref` names the base branch `base` (as the branch, or as the remote's copy of it). */
export const isBase = (ref, base) => [base, `origin/${base}`, `refs/heads/${base}`, `refs/remotes/origin/${base}`].includes(ref);
