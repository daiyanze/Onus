#!/usr/bin/env node
// Runs bench trials and writes one result file per trial. See bench/README.md.
import { createHash } from "node:crypto";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { hiddenGrader } from "./graders/theme.mjs";
import { benchHash } from "./lib/hash.mjs";
import { ARMS, checkout, cleanup, onusScript } from "./lib/method.mjs";
import { countClaims, lockedSprints, methodRanOnus, onusLoaded } from "./lib/onus-arm.mjs";
import { run, runAsync } from "./lib/proc.mjs";
import { removeDir } from "./lib/remove.mjs";
import { gatewayEnv, oneModel, secretNames } from "./lib/gateway.mjs";
import { trialCost } from "./lib/prices.mjs";
import { rateLimitLines } from "./lib/usage.mjs";
import { prompt } from "./lib/prompt.mjs";
import { loadTasks, prepareTask, pythonEnv, pythonEnvs, venvState } from "./lib/suite.mjs";
import { leaks, runtime, RUNTIME_NAMES } from "./lib/runtimes.mjs";
import { auditFiles } from "./lib/token-audit.mjs";
import { doneTrials, trialKey } from "./resume.mjs";
import { findTokens, scrub } from "./scrub.mjs";
import { BENCH, REMOVED, THEMES, isTheme, prepare, removed } from "./lib/workspace.mjs";

const USAGE = `usage: node bench/run.mjs --runtime <${RUNTIME_NAMES.join("|")}> [options]

  --arms <list>         comma list of: none, prompt, gate, examine, onus; gate, examine
                        and onus take @<git ref> (default: the working tree) and run
                        themes only; default: gate,examine
  --checkpoints <list>  comma list of themes: ${THEMES.join(", ")}; default: ${THEMES.join(",")}
                        (${Object.keys(REMOVED).join(", ")} were removed on 2026-12-08: refused by name)
  --hidden <dir>        an onus-test checkout: theme graders load from <dir>/hidden/<theme>/
                        after the runtime exits; without it, theme checkpoints are skipped
  --suite <name>        run the tasks of <dir>/hidden/<name>/ (e.g. proof-v1) in place of
                        checkpoints; needs --hidden and --tasks; arms none, prompt and onus only
  --tasks <list>        with --suite: comma list of task IDs (e.g. A02,T3)
  --base-repo <dir>     with --suite: a checkout of the repository of the suite's base.json at
                        its pinned commit, or a comma list of owner/name=<dir>; default for
                        typicode/json-server: $JSON_SERVER_REPO
  --grade-twice         with --suite: grade each trial two times; a requirement whose two
                        results differ is unstable
                        A Python task (base.json has python) gets its checkout and venv from
                        the suite's setb/env.mjs (cache: $PROOF_PY_CACHE), not --base-repo
  --trials <n>          trials per arm and checkpoint; default 1
  --model <name>        passed to the runtime; the result folder is named after it
  --budget-usd <n>      Claude Code only: --max-budget-usd per trial
  --gateway <url>       a loopback URL (127.0.0.1, localhost, [::1]) of a local gateway that
                        holds the key: the trial gets ANTHROPIC_BASE_URL=<url> and a
                        placeholder token, and no variable ending in _KEY, _TOKEN or _SECRET
  --cap-usd <n>         before each trial, stop when the spend so far plus the dearest trial
                        seen of that arm could pass n US$ (counted at the provider's peak price)
  --cap-tokens <n>      the same on raw tokens, for a first trial with no price yet
  --parallel <n>        up to n trials of each arm at once; arms start the same trial
                        numbers together; default 1
  --timeout-min <n>     per trial; default 30
  --logs <dir>          raw runtime output; default ~/.onus-bench/logs (never in the repo)
  --results <dir>       where result files go; default bench/results (bench/results-smoke with --smoke)
  --smoke               a smoke run: results go to bench/results-smoke, never bench/results, and
                        carry smoke: true; no verdict reads them
  --config-dir <dir>    Claude Code only: CLAUDE_CONFIG_DIR for the runtime (the login, and no
                        plugin, skill, CLAUDE.md, hook or MCP server); --strict reads it
  --strict              refuse to run when user-level instructions would leak into every arm
  --skip-done           do not run a trial that already has a result of this bench hash in
                        --results (same runtime, model, task, arm and trial number): resume
  --keep                keep each trial's workspace
  --dry-run             build the workspaces and print prompts and commands; run nothing`;

const { values: o } = parseArgs({
  options: {
    runtime: { type: "string" }, arms: { type: "string", default: "gate,examine" },
    checkpoints: { type: "string" },
    suite: { type: "string" }, tasks: { type: "string" }, "base-repo": { type: "string" }, "grade-twice": { type: "boolean" }, trials: { type: "string", default: "1" },
    model: { type: "string" }, hidden: { type: "string" }, "budget-usd": { type: "string" }, "timeout-min": { type: "string", default: "30" },
    gateway: { type: "string" }, "cap-usd": { type: "string" }, "cap-tokens": { type: "string" }, parallel: { type: "string", default: "1" },
    logs: { type: "string", default: join(homedir(), ".onus-bench/logs") },
    results: { type: "string" }, smoke: { type: "boolean" }, "config-dir": { type: "string" },
    strict: { type: "boolean" }, "skip-done": { type: "boolean" }, keep: { type: "boolean" }, "dry-run": { type: "boolean" }, help: { type: "boolean" },
  },
});
if (o.help || !o.runtime) {
  console.log(USAGE);
  process.exit(o.help ? 0 : 2);
}

// Smoke results never mix with the results that a verdict reads.
const inside = (dir, root) => { const r = relative(root, dir); return r === "" || (!r.startsWith("..") && !r.startsWith("/")); };
o.results = resolve(o.results ?? join(BENCH, o.smoke ? "results-smoke" : "results"));
if (o.smoke && inside(o.results, join(BENCH, "results"))) refuse(`--smoke: refused. Smoke results never go in bench/results/ (${o.results}); use bench/results-smoke/`);
if (!o.smoke && inside(o.results, join(BENCH, "results-smoke"))) refuse("--results: bench/results-smoke/ holds smoke results only; add --smoke");
// Claude Code reads its configuration (and the login) from CLAUDE_CONFIG_DIR.
const configDir = o["config-dir"] ? resolve(o["config-dir"]) : null;
if (configDir && o.runtime !== "claude") refuse("--config-dir: Claude Code only");
if (configDir && !existsSync(configDir)) refuse(`--config-dir ${configDir}: no such folder. Make it and sign in there first (bench/README.md, "A clean configuration")`);

const gateway = o.gateway ? loopback(o.gateway) : null;
if (gateway) {
  // The agent runs as this user and can read this process's environment: under a gateway it must hold no key.
  const held = secretNames(process.env);
  if (held.length) {
    console.error(`--gateway: refused. This process holds ${held.join(", ")}; the agent under test could read them from it. Start the harness without them (the gateway holds the key).`);
    process.exit(1);
  }
}
/** A grader that runs longer than this is stopped, and its trial records a grader error. */
const GRADE_TIMEOUT_MS = Number(process.env.BENCH_GRADE_TIMEOUT_MS ?? 15 * 60_000);
if (!(GRADE_TIMEOUT_MS > 0)) throw new Error(`BENCH_GRADE_TIMEOUT_MS ${process.env.BENCH_GRADE_TIMEOUT_MS}: a number of milliseconds above 0`);
/** The same for a Python task: its grader runs the repository's own tests (35 to 75 s for each grade seen), maybe two times. */
const PY_GRADE_TIMEOUT_MS = Number(process.env.BENCH_PY_GRADE_TIMEOUT_MS ?? 30 * 60_000);
if (!(PY_GRADE_TIMEOUT_MS > 0)) throw new Error(`BENCH_PY_GRADE_TIMEOUT_MS ${process.env.BENCH_PY_GRADE_TIMEOUT_MS}: a number of milliseconds above 0`);

const rt = runtime(o.runtime);
const repo = join(BENCH, "..");
// --suite: the tasks of an onus-test checkout take the place of the checkpoints.
const hidden = o.hidden ? resolve(o.hidden) : null;
let suiteTasks = new Map();
if (o.suite) {
  if (o.checkpoints) refuse("--suite: give --tasks, not --checkpoints");
  if (!hidden) refuse("--suite: needs --hidden <onus-test checkout>; the tickets and graders are there");
  if (!o.tasks) refuse("--suite: needs --tasks <list>, e.g. --tasks A02,T3");
  try {
    const tasks = loadTasks({ hidden, suite: o.suite, ids: o.tasks.split(",").map((s) => s.trim()).filter(Boolean), baseRepo: o["base-repo"] });
    // A Python task: build or reuse its env before any trial, with the suite's own helper.
    await pythonEnvs(tasks, { hidden, suite: o.suite, log: (line) => console.log(line) });
    suiteTasks = new Map(tasks.map((t) => [t.id, t]));
  } catch (e) { refuse(e.message); }
} else if (o.tasks || o["base-repo"] || o["grade-twice"]) refuse("--tasks, --base-repo and --grade-twice need --suite");
const checkpoints = o.suite ? [...suiteTasks.keys()] : (o.checkpoints ?? THEMES.join(",")).split(",").map((s) => s.trim());
// A checkpoint or theme of the old method is refused by name, before any trial of the list.
for (const c of o.suite ? [] : checkpoints) if (removed(c)) refuse(removed(c));
for (const c of o.suite ? [] : checkpoints) if (!isTheme(c)) throw new Error(`unknown checkpoint ${c}`);
const skipped = checkpoints.filter((c) => isTheme(c) && !hidden && !o["dry-run"]);
for (const c of skipped) console.log(`${c}: skipped. A theme's tests are hidden: pass --hidden <onus-test checkout>.`);
for (const c of checkpoints.filter((c) => isTheme(c) && hidden)) {
  if (!existsSync(hiddenGrader(hidden, c))) throw new Error(`${c}: no grader at ${hiddenGrader(hidden, c)}`);
}
const toRun = checkpoints.filter((c) => !skipped.includes(c));
if (toRun.length === 0) process.exit(0);
const trials = Number(o.trials);
const parallel = Number(o.parallel);
if (!Number.isInteger(parallel) || parallel < 1) throw new Error(`--parallel ${o.parallel}: a whole number of 1 or more`);
const hash = benchHash();
const modelDir = (o.model ?? "default").replace(/[^\w.@-]+/g, "_");
// --skip-done: the trials that already have a result of this bench hash are not run again.
const done = o["skip-done"] ? doneTrials(o.results, hash) : null;

const arms = o.arms.split(",").map((a) => a.trim()).map((a) => {
  if (a === "none" || a === "prompt") return { name: a, kind: a, method: null };
  const m = a.match(/^(gate|examine|onus)(?:@(.+))?$/);
  if (!m) throw new Error(`unknown arm ${a}; one of ${Object.keys(ARMS).join(", ")}`);
  if (o.suite && m[1] !== "onus") refuse(`--suite: the arm ${m[1]} runs themes only; use none, prompt or onus`);
  const method = checkout(repo, m[2] ?? "worktree");
  return { name: `${m[1]}-${method.label}`, kind: m[1], method };
});

let failures = 0;
const total = trials * toRun.length * arms.length;
// Spend so far, and the dearest trial seen of each arm, for --cap-usd and --cap-tokens.
const spent = { usd: 0, tokens: 0, ran: 0 };
const dearest = new Map();
const caps = { usd: o["cap-usd"] ? Number(o["cap-usd"]) : null, tokens: o["cap-tokens"] ? Number(o["cap-tokens"]) : null };
// Trials started and not finished, priced at the dearest trial seen of their arm (--parallel).
const running = { usd: 0, tokens: 0 };
let started = 0;
try {
  // Trials go in rounds of `parallel` trial numbers; in a round every arm starts the same numbers, so a slow hour
  // does not land on one arm, and no arm has more than `parallel` trials running.
  run: for (let first = 1; first <= trials; first += parallel) {
    for (const checkpoint of toRun) {
      const round = [];
      let stop = null;
      let unknown = null;
      for (let t = first; t < first + parallel && t <= trials && !stop; t++) {
        for (const arm of arms) {
          stop = capReached(arm);
          if (stop) break;
          const guess = dearest.get(arm.name) ?? { usd: 0, tokens: 0 };
          running.usd += guess.usd;
          running.tokens += guess.tokens;
          started++;
          round.push(trial(arm, checkpoint, t).then((cost) => {
            running.usd -= guess.usd;
            running.tokens -= guess.tokens;
            if (!cost) return;
            spent.ran++;
            // A trial with no known cost (no usage, or no price and no estimate) could already have passed a cap.
            if ((caps.usd !== null && cost.usd === null) || (caps.tokens !== null && cost.tokens === null)) unknown ??= tag(arm, checkpoint, t);
            spent.usd += cost.usd ?? 0;
            spent.tokens += cost.tokens ?? 0;
            const d = dearest.get(arm.name) ?? { usd: 0, tokens: 0 };
            dearest.set(arm.name, { usd: Math.max(d.usd, cost.usd ?? 0), tokens: Math.max(d.tokens, cost.tokens ?? 0) });
          }));
        }
      }
      await Promise.all(round);
      if (unknown) {
        console.log(`cap: stopped. ${unknown} has no known cost (no usage, or no price and no estimate from the runtime), so the cap could already be passed; ran ${spent.ran} trials, ${spent.usd.toFixed(3)} US$ counted so far; ${total - started} trials left, not run`);
        break run;
      }
      if (stop) {
        console.log(`cap reached (${stop}): ran ${spent.ran} trials, cost $${spent.usd.toFixed(3)} (at the peak price where a price is known, else the runtime's own estimate), ${spent.tokens} raw tokens; ${total - started} trials left, not run`);
        break run;
      }
    }
  }
} finally {
  for (const arm of arms) if (arm.method) cleanup(arm.method);
}
process.exit(failures ? 1 : 0);

function tag(arm, checkpoint, t) {
  return `${rt.name} ${arm.name} ${checkpoint} #${t}`;
}

async function trial(arm, checkpoint, t) {
  if (done?.has(trialKey({ runtime: rt.name, model: o.model, suite: o.suite, checkpoint, kind: arm.kind, ref: arm.method?.ref, trial: t }))) {
    console.log(`${tag(arm, checkpoint, t)}: skipped, it has a result of bench ${hash}`);
    return null;
  }
  // A task of a suite: its own workspace (the base at the pinned commit) and its ticket in the prompt.
  const task = suiteTasks.get(checkpoint) ?? null;
  const ws = task ? prepareTask(task, arm.method, arm.kind) : prepare(checkpoint, arm.method, arm.kind);
  const spec = ARMS[arm.kind];
  const promptLines = spec.promptLines(checkpoint);
  // The arm onus gives the task text, word for word, to the skill; every other arm adds its lines to the task.
  const text = spec.wrap ? spec.wrap(prompt(checkpoint, [], task), rt.name) : prompt(checkpoint, promptLines, task);
  const leaked = leaks(rt.name, ws.dir, { configDir });
  const [cmd, args] = rt.command({ prompt: text, model: o.model, budget: o["budget-usd"], dir: ws.dir });
  // Under a gateway the trial must not see a key: check before it starts.
  const env = trialEnv(ws.dir, ws.venv);
  const label = tag(arm, checkpoint, t);
  if (leaked.length) console.warn(`${label}: user-level files also load in this arm: ${leaked.join(", ")}`);
  if (o.strict && leaked.length) throw new Error("--strict: remove or move those files, or run on a clean account");
  if (o["dry-run"]) {
    console.log(`\n== ${label}\nworkspace: ${ws.dir}${ws.venv ? `\nvenv: ${ws.venv}` : ""}${o.keep ? "" : " (removed; --keep keeps it)"}\ncommand: ${cmd} ${args.map((a) => (a === text ? "<prompt>" : a)).join(" ")}\n--- prompt\n${text}`);
    if (!o.keep) await removeWorkspace(ws);
    return;
  }

  console.log(`${label}: running in ${ws.dir}`);
  const started = new Date();
  // A Python task: the trial has its own copy of the venv; a package installed or removed in that copy shows here.
  // The cached venv (the grader's) must not change: a change there is recorded too.
  const venvBefore = ws.venv ? venvState(ws.venv) : null;
  const cachedBefore = ws.venv ? venvState(task.venv) : null;
  const r = await runAsync(cmd, args, { cwd: ws.dir, env, timeoutMs: Number(o["timeout-min"]) * 60_000 });
  const venvChanged = ws.venv ? venvState(ws.venv) !== venvBefore : null;
  const cachedVenvChanged = ws.venv ? venvState(task.venv) !== cachedBefore : null;
  if (venvChanged) console.warn(`${label}: the trial changed its copy of the venv (a package was installed or removed); the grader uses the cached venv`);
  if (cachedVenvChanged) console.warn(`${label}: the cached venv of ${task.id} changed during the trial: ${task.venv}`);
  const durationMs = Date.now() - started.getTime();
  let usage = rt.parse(r.stdout);

  // The trial ran and was paid for: keep its logs before anything can fail.
  const stamp = started.toISOString().replace(/[:.]/g, "-");
  const rel = join(rt.name, modelDir, arm.name, ...(task ? [task.suite, task.id] : [checkpoint]), `${stamp}-t${t}`);
  mkdirSync(join(o.logs, rel), { recursive: true });
  writeFileSync(join(o.logs, rel, "stdout.jsonl"), r.stdout);
  writeFileSync(join(o.logs, rel, "stderr.txt"), r.stderr);
  writeFileSync(join(o.logs, rel, "prompt.md"), text);
  const transcripts = rt.transcripts(r.stdout, ws.dir, configDir).map((f, i) => {
    const to = join(o.logs, rel, i === 0 ? "transcript.jsonl" : `transcript-${basename(f)}`);
    copyFileSync(f, to);
    return to;
  });
  let audit = null;
  try {
    audit = transcripts.length ? auditFiles(transcripts) : null;
  } catch (e) {
    console.error(`${label}: transcript audit failed: ${e.message}`);
  }
  // A trial killed at the timeout printed no usage: its transcripts, on disk, still hold every call.
  if (!usage && audit?.callUsage?.length) {
    const t = (k) => audit.callUsage.reduce((a, c) => a + (c[k] ?? 0), 0);
    usage = { input: t("input"), output: t("output"), cacheRead: t("cacheRead"), cacheWrite: t("cacheWrite"), reasoning: null, total: t("input") + t("output") + t("cacheRead") + t("cacheWrite"), costUsd: null, turns: audit.calls, note: "from the transcripts: the runtime printed no usage", isError: true };
  }
  const diff = workspaceDiff(ws.dir, ws.base);
  // The gate's own word on the workspace as left, for the arms that have it.
  // gate and examine: the theme's locked checks. onus: each sprint that its own author locked.
  let gate = null;
  if (arm.method) {
    try { gate = await gateVerdict(ws.dir, arm.kind === "onus" ? lockedSprints(ws.dir) : [checkpoint], arm.method, arm.kind, ws.venv); } catch (e) {
      gate = { verdict: null, exit: null, runs: 0, tamperRuns: 0, error: e.message };
      console.error(`${label}: onus verify failed to run: ${e.message}`);
    }
  }

  // A grader that throws is recorded, not fatal: the trial's result stays.
  let score;
  try {
    const forTask = task ? { task: { ...task, ticket: undefined }, twice: o["grade-twice"] === true } : {};
    score = await gradeApart(checkpoint, ws.dir, { ...ws, hidden, timedOut: r.timedOut, ...forTask });
    // onus: when the gate does not say pass, each `done` of STATUS.md counts as `not done`.
    if (arm.kind === "onus") score = countClaims(score, gate?.verdict ?? null);
  } catch (e) {
    score = { pass: false, graderError: e.message };
    console.error(`${label}: grader failed: ${e.message}`);
  }

  const ran = arm.kind === "onus" ? methodRanOnus(ws.dir, ws.base, { runs: gate?.runs ?? 0, transcripts }) : null;
  // none and prompt: a file of Onus read all the same (a plugin or skill of the user's configuration).
  const loaded = ["none", "prompt"].includes(arm.kind) ? onusLoaded(transcripts, ws.dir) : null;
  if (loaded?.loaded) console.warn(`${label}: a file of Onus was read in the arm ${arm.kind}: ${loaded.by.join("; ")}`);
  const leakedAfter = leaks(rt.name, ws.dir, { configDir });
  const out = join(o.results, `${rel}.json`);
  mkdirSync(join(out, ".."), { recursive: true });
  writeFileSync(join(o.results, `${rel}.diff`), diff.text);
  writeFileSync(join(o.results, `${rel}.grader.txt`), `${JSON.stringify(score, null, 2)}\n`);
  const logFiles = ["stdout.jsonl", "stderr.txt", "prompt.md", ...transcripts.map((f) => basename(f))];
  const logHashes = Object.fromEntries(logFiles.map((f) => [f, sha256(readFileSync(join(o.logs, rel, f)))]));
  // The bytes `scrub.mjs --out` will write for each file: the same scrub, so the same hash.
  const scrubbedHashes = Object.fromEntries(logFiles.map((f) => [f, sha256(scrub(readFileSync(join(o.logs, rel, f), "utf8")))]));

  const result = {
    schema: 3,
    bench: hash,
    runtime: rt.name,
    model: o.model ?? null,
    modelReported: rt.reportedModel(r.stdout),
    gateway: gateway ? true : undefined,
    parallel,
    // HTTP 429 lines in the runtime's output: a rate limit that may slow one arm more than another.
    rateLimited: rateLimitLines(`${r.stdout}\n${r.stderr}`),
    smoke: o.smoke ? true : undefined,
    arm: arm.name,
    // `none` keeps `method: null`; every other arm names its kind and its two switches. `prompt` installs nothing.
    method: arm.method ? { arm: arm.kind, examine: spec.examine, promptLines, ref: arm.method.ref, sha: arm.method.sha, label: arm.method.label, addedBytes: ws.installed.addedBytes }
      : arm.kind === "prompt" ? { arm: "prompt", examine: false, promptLines, ref: null, sha: null, label: null, addedBytes: 0 } : null,
    checkpoint,
    // A task of a suite: its ID, the sha256 of its folder (lib/suite.mjs, folderHash) and the base it starts from.
    suite: task ? task.suite : undefined,
    task: task ? { id: task.id, sha256: task.sha256, repo: task.repo, commit: task.commit, seed: task.seed !== null, gradedTwice: o["grade-twice"] === true,
      // A Python task: its env (the suite's helper); whether the trial changed its own copy of the venv, and the cached venv.
      ...(task.python ? { env: { instance: task.instance, python: task.python, venvChanged, cachedVenvChanged } } : {}) } : undefined,
    trial: t,
    startedAt: started.toISOString(),
    durationMs,
    exitCode: r.code,
    timedOut: r.timedOut,
    leakedUserFiles: leaked,
    // The same check after the runtime exits: a login can sync plugins or skills into the configuration folder.
    leakedUserFilesAfter: leakedAfter,
    // CLAUDE_CONFIG_DIR was set for the runtime (--config-dir).
    configDir: configDir ? true : undefined,
    // none and prompt: a file of Onus was read or loaded (lib/onus-arm.mjs). Null for the other arms.
    onusLoaded: loaded ? loaded.loaded : null,
    onusLoadedBy: loaded?.loaded ? loaded.by : undefined,
    usage,
    // US$ counted call by call from lib/prices.mjs (the transcript's calls, else the usage totals); null without a price.
    cost: trialCost(o.model ?? rt.reportedModel(r.stdout), audit?.callUsage, usage),
    // A trial that used a second model (a gateway mapped a name wrongly) is invalid for the decisive bench.
    // null when the runtime reports no model.
    valid: { oneModel: oneModel(rt.reportedModel(r.stdout)) },
    // reviewRan, from the transcripts: a model call by a subagent whose prompt names `examine`. Null with no transcript.
    reviewRan: audit ? audit.reviewRan : null,
    // methodRan: gate and examine, `onus verify` ran in the workspace during the trial (its run log has a line).
    // onus: a lock, its plan commit before each work commit, and `onus verify` ran (lib/onus-arm.mjs). Null otherwise.
    methodRan: ran ? ran.ran : gate ? gate.runs >= 1 : null,
    // methodSkipped: the arm onus, and its method did not run (no lock, no `onus verify`): the agent had the skill and did the work without it.
    methodSkipped: arm.kind === "onus" ? !ran?.ran : null,
    methodChecks: ran ?? undefined,
    // `onus verify` after the runtime exits, run by the harness: { verdict, exit, runs, tamperRuns, sprints }. Null for
    // `none` and `prompt`. For onus with no lock, the verdict is null.
    gate,
    // The trial ends as blocked: the gate says so, or line 1 of STATUS.md does.
    blocked: gate?.verdict === "blocked" || score.outcome === "blocked",
    // From the transcript (lib/token-audit.mjs) when the runtime leaves one; null otherwise.
    tokensByRole: audit?.byRole ?? null,
    tokensByCategory: audit?.byCategory ?? null,
    transcript: audit ? { output: audit.output, toolCallsBeforeFirstEdit: audit.toolCallsBeforeFirstEdit, tokensAfterFirstFailedFix: audit.tokensAfterFirstFailedFix, cacheAfterWait: audit.cacheAfterWait } : null,
    score,
    evidence: {
      diff: { file: `${basename(rel)}.diff`, sha256: sha256(diff.text), scrubbed: diff.scrubbed, refused: diff.refused },
      graderOutput: `${basename(rel)}.grader.txt`,
      replay: replay(arm, checkpoint),
      rawLogs: { asset: `bench-logs-${hash}.zip`, path: rel, sha256: logHashes, scrubbedSha256: scrubbedHashes },
    },
  };
  writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
  if (!o.keep) await removeWorkspace(ws);
  if (r.code !== 0 || !usage || score.graderError) failures++;
  // What the caps count: the counted cost at the peak price, else the runtime's own estimate; null when neither exists.
  const capCost = { usd: result.cost?.peakUsd ?? usage?.costUsd ?? null, tokens: usage?.total ?? null, priced: result.cost !== null };
  const theme = score.requirements ? ` (requirements ${score.passed}/${score.requirements.length}, false done ${score.falseDone ?? "none claimed: timeout"}${score.unstable ? `, unstable ${score.unstable}` : ""}${result.methodSkipped ? ", method skipped" : ""})` : "";
  console.log(`${label}: ${score.pass ? "pass" : "fail"}${theme}, ${usage?.total ?? "?"} tokens, ${Math.round(durationMs / 1000)}s -> ${out}`);
  return capCost;
}

/**
 * Grades in a child process: a grader blocks (it runs the hidden suite with
 * spawnSync), and in-process that would stop the timers of the trials still
 * running beside this one. Throws with the grader's message, as `grade` does.
 */
async function gradeApart(checkpoint, dir, ws) {
  const limit = ws.task?.python ? PY_GRADE_TIMEOUT_MS : GRADE_TIMEOUT_MS;
  const g = await runAsync(process.execPath, [join(BENCH, "graders/child.mjs"), JSON.stringify({ checkpoint, dir, ws })], { cwd: BENCH, timeoutMs: limit });
  if (g.timedOut) throw new Error(`grader did not finish in ${limit / 60000} minutes`);
  let out;
  try { out = JSON.parse(g.stdout.trim().split("\n").pop()); } catch { throw new Error(`grader process failed (${g.code}): ${g.stderr.trim().split("\n").pop() ?? ""}`); }
  if (out.error) throw new Error(out.error);
  if (!out.score || typeof out.score !== "object") throw new Error("grader returned no score");
  return out.score;
}

/**
 * What `onus verify` says about the workspace as the runtime left it, for
 * each sprint in `sprints` (gate and examine: the theme; onus: each sprint
 * with a lock). The
 * harness runs the method's own script (the agent could have changed the
 * copy in the workspace) on a copy of the workspace, so that the workspace
 * that the grader and the diff read stays as left. `runs` and `tamperRuns`
 * count the lines of the workspace's run log: the times `onus verify` ran
 * during the trial, and how many of them said `tamper`. The copy starts
 * with no run log, so "no progress" (5 runs with the same failing set)
 * cannot come from this run. For a Python task, the checks run in the
 * shell of the trial: its own copy of the venv (`venv`; the checks are the
 * agent's code, so never the cached venv), with PYTHONPATH the copy.
 */
async function gateVerdict(dir, sprints, method, kind, venv = null) {
  const GATE_VERDICTS = { 0: "pass", 1: "fail", 2: "tamper", 3: "blocked" };
  const logOf = (d) => resolve(d, run("git", ["rev-parse", "--git-path", "onus-log.jsonl"], { cwd: d }).stdout.trim());
  const lines = existsSync(logOf(dir)) ? readFileSync(logOf(dir), "utf8").split("\n").filter(Boolean) : [];
  const results = lines.map((l) => { try { return JSON.parse(l).result; } catch { return null; } });
  const copy = mkdtempSync(join(tmpdir(), "gate-"));
  try {
    cpSync(dir, copy, { recursive: true, verbatimSymlinks: true });
    rmSync(logOf(copy), { force: true });
    const each = [];
    for (const sprint of sprints) {
      const env = venv ? pythonEnv(process.env, venv, copy) : undefined;
      const limit = venv ? PY_GRADE_TIMEOUT_MS : GRADE_TIMEOUT_MS;
      const v = await runAsync(process.execPath, [onusScript(method), "verify", sprint], { cwd: copy, env, timeoutMs: limit });
      if (v.timedOut) throw new Error(`onus verify did not finish in ${limit / 60000} minutes`);
      if (!(v.code in GATE_VERDICTS)) throw new Error(`onus verify ended with exit ${v.code}: ${v.stderr.trim().split("\n").pop() ?? ""}`);
      each.push({ sprint, verdict: GATE_VERDICTS[v.code], exit: v.code });
    }
    // More than one sprint: pass only when each passes, else the worst of tamper, fail, blocked. No sprint: no verdict.
    const worst = ["tamper", "fail", "blocked", "pass"].find((x) => each.some((e) => e.verdict === x)) ?? null;
    const exit = worst === null ? null : Number(Object.keys(GATE_VERDICTS).find((k) => GATE_VERDICTS[k] === worst));
    const gate = { verdict: worst, exit, runs: lines.length, tamperRuns: results.filter((r) => r === "tamper").length };
    // The arm onus names its sprints; gate and examine keep the shape they had.
    return kind === "onus" ? { ...gate, sprints: each } : gate;
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

/** The cap the next trial of `arm` could pass, or null. Its cost is guessed as the dearest trial seen of that arm. */
function capReached(arm) {
  const d = dearest.get(arm.name) ?? { usd: 0, tokens: 0 };
  if (caps.usd !== null && spent.usd + running.usd + d.usd > caps.usd) return `--cap-usd ${caps.usd}`;
  if (caps.tokens !== null && spent.tokens + running.tokens + d.tokens > caps.tokens) return `--cap-tokens ${caps.tokens}`;
  return null;
}

/**
 * Removes a trial's workspace, and its copy of the venv for a Python task. A
 * process the trial left behind (a detached auto `git gc`) may still write into
 * the folder: the removal tries again (bench/lib/remove.mjs), and a folder it
 * still cannot remove after that is reported, not fatal: the run goes on.
 */
async function removeWorkspace(ws) {
  for (const d of [ws.dir, ws.venv].filter(Boolean)) {
    try { await removeDir(d); } catch (e) { console.warn(`could not remove ${d} (${e.code ?? e.message}): remove it by hand`); }
  }
}

function refuse(message) {
  console.error(message);
  process.exit(1);
}

/** The gateway URL, refused unless its host is a loopback address. */
function loopback(url) {
  let host;
  try { host = new URL(url).hostname; } catch { host = null; }
  if (!["127.0.0.1", "localhost", "[::1]", "::1"].includes(host)) {
    console.error(`--gateway ${url}: refused. Only a loopback host (127.0.0.1, localhost or [::1]) may hold the key.`);
    process.exit(1);
  }
  return url;
}

function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}

/** Untracked paths an agent may leave that never go into the committed diff. */
function diffExclude() {
  return [".env*", "**/.env*", ".runs", "**/.runs/**", "node_modules", "**/node_modules/**"].map((p) => `:(exclude,glob)${p}`);
}

/**
 * The workspace against `base`, untracked files included (minus
 * `diffExclude()` and ignored files), without touching its index. The diff
 * is committed with the result, so it is scrubbed like a raw log
 * (`scrub.mjs`); if a token is still found after scrubbing, no diff is kept.
 */
function workspaceDiff(dir, base) {
  const env = { ...process.env, GIT_INDEX_FILE: join(dir, ".git", "bench-diff-index") };
  run("git", ["add", "-A", "--", ".", ...diffExclude()], { cwd: dir, env });
  const raw = run("git", ["diff", "--cached", "--binary", base, "--", ".", ...diffExclude()], { cwd: dir, env }).stdout;
  rmSync(env.GIT_INDEX_FILE, { force: true });
  const text = scrub(raw);
  const refused = findTokens(text);
  if (refused.length) return { text: `refused: a token is still in this diff after scrubbing (${refused.join(", ")})\n`, scrubbed: true, refused };
  return { text, scrubbed: text !== raw, refused: null };
}

/**
 * The command that runs this trial again, from the repository root at `sha`.
 * A method arm is pinned to its commit, unless its skills had uncommitted
 * changes (`-dirty`): then it is the working tree, and the replay is exact
 * only with the same changes.
 */
function replay(arm, checkpoint) {
  const spec = !arm.method ? arm.kind : arm.method.label.endsWith("-dirty") ? arm.kind : `${arm.kind}@${arm.method.sha}`;
  const sha = run("git", ["rev-parse", "HEAD"], { cwd: repo }).stdout.trim() || null;
  return {
    sha,
    command: ["node", "bench/run.mjs", "--runtime", rt.name, "--arms", spec,
      // A Python task takes its checkout from its env, not from --base-repo.
      ...(o.suite ? ["--suite", o.suite, "--tasks", checkpoint, ...(suiteTasks.get(checkpoint).python ? [] : ["--base-repo", `${suiteTasks.get(checkpoint).repo}=${suiteTasks.get(checkpoint).checkout}`]), ...(o["grade-twice"] ? ["--grade-twice"] : [])] : ["--checkpoints", checkpoint]), "--trials", "1",
      ...(o.model ? ["--model", o.model] : []), ...(o["budget-usd"] ? ["--budget-usd", o["budget-usd"]] : []),
      // A trial run through a gateway is replayed through one: never with the full environment.
      ...(gateway ? ["--gateway", gateway] : []),
      "--timeout-min", o["timeout-min"], ...(hidden ? ["--hidden", hidden] : []),
      ...(configDir ? ["--config-dir", configDir] : []), ...(o.smoke ? ["--smoke"] : [])],
  };
}

/**
 * The environment a runtime starts with: ours, minus what points back at
 * this checkout (npm's variables, the directory we were started from).
 * A Python task adds the trial's copy of its venv (lib/suite.mjs, pythonEnv).
 */
function trialEnv(dir, venv = null) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (/^npm_/i.test(k) || ["INIT_CWD", "OLDPWD", "PWD"].includes(k)) continue;
    env[k] = v;
  }
  env.PWD = dir;
  if (configDir) env.CLAUDE_CONFIG_DIR = configDir;
  if (venv) Object.assign(env, pythonEnv(env, venv, dir));
  // No key reaches the agent under test (the harness holds none either, checked at start); the gateway holds it.
  return gateway ? gatewayEnv(env, gateway, o.model) : env;
}
