#!/usr/bin/env node
// Runs the review bench: one review per case, arm and run, each in a
// workspace with the PR's base and head and nothing later. Writes a result
// file per review and a blind grading sheet. See bench/review/README.md.
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { runAsync } from "../lib/proc.mjs";
import { leaks, runtime, RUNTIME_NAMES } from "../lib/runtimes.mjs";
import { ARMS, checkArm, installArm, loadCases, prompt, REVIEW, sheet, source, workspace } from "./lib.mjs";

const USAGE = `usage: node bench/review/run.mjs --runtime <${RUNTIME_NAMES.join("|")}> [options]

  --arms <list>       comma list of ${ARMS.join(", ")}; cross-examine@<git ref> for another
                      version; default: all three
  --cases <list>      case ids, or main (not holdout), holdout, all; default: main
  --runs <n>          reviews per case and arm; default 2
  --vcr <dir>         a checkout of agent-skills at the pinned commit (verified-code-review arm)
  --case-file <file>  default bench/review/cases.json (holdout.txt beside it)
  --mirrors <dir>     bare clones of the cases' repositories; default ~/.onus-bench/review-mirrors
  --out <dir>         results, sheets and key; default bench/results/review/<runtime>/<model>/<time>
  --model <name>      passed to the runtime
  --budget-usd <n>    Claude Code only: --max-budget-usd per review
  --timeout-min <n>   per review; default 20
  --keep              keep each workspace
  --dry-run           build the workspaces and print the prompts; run nothing`;

const { values: o } = parseArgs({
  options: {
    runtime: { type: "string" }, arms: { type: "string", default: ARMS.join(",") }, cases: { type: "string", default: "main" },
    runs: { type: "string", default: "2" }, vcr: { type: "string" }, "case-file": { type: "string", default: join(REVIEW, "cases.json") },
    mirrors: { type: "string", default: join(homedir(), ".onus-bench/review-mirrors") }, out: { type: "string" },
    model: { type: "string" }, "budget-usd": { type: "string" }, "timeout-min": { type: "string", default: "20" },
    keep: { type: "boolean" }, "dry-run": { type: "boolean" }, help: { type: "boolean" },
  },
});
if (o.help || !o.runtime) {
  console.log(USAGE);
  process.exit(o.help ? 0 : 2);
}

const rt = runtime(o.runtime);
const all = loadCases(resolve(o["case-file"]));
const pick = o.cases.split(",").map((s) => s.trim());
const cases = all.filter((c) => pick.includes("all") || pick.includes(c.id) || (pick.includes("main") && !c.holdout) || (pick.includes("holdout") && c.holdout));
for (const id of pick) if (!["all", "main", "holdout"].includes(id) && !all.some((c) => c.id === id)) throw new Error(`unknown case ${id}`);
const arms = o.arms.split(",").map((a) => a.trim()).map((a) => {
  const [name, ref] = a.split("@");
  if (!ARMS.includes(name) || (ref && name !== "cross-examine")) throw new Error(`unknown arm ${a}`);
  return { name, ref, label: ref ? `${name}@${ref}` : name };
});
if (new Set(arms.map((a) => a.label)).size !== arms.length) {
  console.error(`--arms lists an arm twice: ${o.arms}`);
  process.exit(2);
}
/** A whole number (or any positive number with `frac`) above 0, else exit 2 before anything runs. */
const positive = (flag, frac) => {
  const v = o[flag];
  if (!(frac ? /^\d+(\.\d+)?$/ : /^\d+$/).test(v) || Number(v) <= 0) {
    console.error(`--${flag} must be a ${frac ? "" : "whole "}number above 0, not ${JSON.stringify(v)}`);
    process.exit(2);
  }
  return Number(v);
};
const runs = positive("runs");
const timeoutMs = positive("timeout-min", true) * 60_000;
const armOpts = (arm) => ({ repo: join(REVIEW, "../.."), ref: arm.ref, vcr: o.vcr && resolve(o.vcr) });
for (const arm of arms) {
  try {
    checkArm(arm.name, armOpts(arm));
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
}
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const out = resolve(o.out ?? join(REVIEW, "../results/review", rt.name, (o.model ?? "default").replace(/[^\w.@-]+/g, "_"), stamp));
const keyFile = join(out, "key.json");
mkdirSync(join(out, "sheets"), { recursive: true });
mkdirSync(join(out, "runs"), { recursive: true });
mkdirSync(o.mirrors, { recursive: true });
const key = existsSync(keyFile) ? JSON.parse(readFileSync(keyFile, "utf8")) : {};

let failures = 0;
for (const c of cases) {
  const src = source(c, o.mirrors);
  for (let r = 1; r <= runs; r++) for (const arm of arms) await review(c, src, arm, r);
}
process.exit(failures ? 1 : 0);

async function review(c, src, arm, r) {
  const dir = workspace(c, src);
  const skill = installArm(arm.name, dir, armOpts(arm));
  const text = prompt(skill);
  const [cmd, args] = rt.command({ prompt: text, model: o.model, budget: o["budget-usd"], dir });
  const tag = `${rt.name} ${arm.label} ${c.id} #${r}`;
  const leaked = leaks(rt.name, dir);
  if (leaked.length) console.warn(`${tag}: user-level files also load in this arm: ${leaked.join(", ")}`);
  if (o["dry-run"]) {
    console.log(`\n== ${tag}\nworkspace: ${dir}\ncommand: ${cmd} ${args.map((a) => (a === text ? "<prompt>" : a)).join(" ")}\n--- prompt\n${text}`);
    if (!o.keep) rmSync(dir, { recursive: true, force: true });
    return;
  }
  const started = Date.now();
  const res = await runAsync(cmd, args, { cwd: dir, env: env(dir), timeoutMs });
  const usage = rt.parse(res.stdout);
  const reviewText = existsSync(join(dir, "REVIEW.md")) ? readFileSync(join(dir, "REVIEW.md"), "utf8") : "";
  const id = randomBytes(4).toString("hex");
  const runFile = join(out, "runs", `${c.id}-${arm.label.replace(/[^\w.-]+/g, "_")}-r${r}-${id}.json`);
  const result = {
    schema: 1, case: c.id, holdout: c.holdout, pr: c.pr, runtime: rt.name, model: o.model ?? null, modelReported: rt.reportedModel(res.stdout),
    arm: arm.name, armRef: arm.ref ?? null, armLabel: arm.label, run: r, sheet: id, durationMs: Date.now() - started, exitCode: res.code, timedOut: res.timedOut,
    leakedUserFiles: leaked, usage, review: reviewText,
  };
  writeFileSync(runFile, `${JSON.stringify(result, null, 2)}\n`);
  writeFileSync(join(out, "sheets", `${id}.md`), sheet(id, c, reviewText));
  key[id] = { case: c.id, holdout: c.holdout, arm: arm.label, run: r, result: `runs/${runFile.split("/").pop()}` };
  writeFileSync(keyFile, `${JSON.stringify(key, null, 2)}\n`);
  if (!o.keep) rmSync(dir, { recursive: true, force: true });
  if (res.code !== 0 || !usage) failures++;
  console.log(`${tag}: exit ${res.code}, ${usage?.total ?? "?"} tokens -> sheets/${id}.md`);
}

/** Our environment minus what points back at this checkout. */
function env(dir) {
  const e = {};
  for (const [k, v] of Object.entries(process.env)) if (!/^npm_/i.test(k) && !["INIT_CWD", "OLDPWD", "PWD"].includes(k)) e[k] = v;
  e.PWD = dir;
  return e;
}
