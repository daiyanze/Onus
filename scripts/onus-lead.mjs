// Onus, above the core: the commands of the method and the long tail.
// scripts/onus-more.mjs hands the command line to `main` here, for these commands only. The core (onus.mjs and
// onus-more.mjs: lock, verify, ci, status) imports nothing from this file and works when it is absent.
//
//   onus examine <sprint> --base <ref> [--setup "<command>"]  the examiner on the diff from <ref>: $ONUS_EXAMINER (a shell command, the prompt in $ONUS_PROMPT), else a subagent
//   onus examine <sprint> --drop "<finding>" --why <word>      a finding that is not kept: one line in evidence/<sprint>/examine.md (words: not-true, no-check, out-of-request)
//   onus tokens <sprint> <transcript.jsonl>...                 what each part of a sprint cost and bought; how often each skill file was opened
//   onus brief <sprint>                                        the page of one request, from facts only (plan, revision 13, item 1)
//   onus brief --sprint [--base <ref>]                         the page of a sprint branch: each request it adds against <ref> (main), the worst first (item 2)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { RUNNERS, Stop, flag, git, gitPaths, lines, runCheck, sprintDir, tryGit, tryPaths } from "./onus.mjs";
import { LEVELS, STATUS, blockedReason, levelOf, liveChecks, numstat, resultLine, runTimeLines, stateLine, touched, workState } from "./onus-more.mjs";

const probe = await import("./onus-probe.mjs").catch((e) => { if (e.code === "ERR_MODULE_NOT_FOUND") return null; throw e; });

/**
 * The calls of the main session (the lead, or the writer when there is no lead), one per message id in time order,
 * that follow a call with a `sleep` or a wait for CI (the category `ciWait` of bench/lib/token-audit.mjs).
 */
export function mainCallsAfterWait(files, category) {
  const byId = new Map();
  for (const file of files) for (const row of lines(readFileSync(file, "utf8"))) {
    let e; try { e = JSON.parse(row); } catch { continue; }
    if (e.type !== "assistant" || e.isSidechain || !e.message?.usage) continue;
    const id = e.message.id ?? `main:${byId.size}`;
    const c = byId.get(id) ?? { at: Date.parse(e.timestamp), waits: false };
    for (const b of Array.isArray(e.message.content) ? e.message.content : []) if (b.type === "tool_use" && category(b.name, b.input, "lead") === "ciWait") c.waits = true;
    byId.set(id, c);
  }
  const calls = [...byId.values()].sort((a, b) => a.at - b.at);
  return calls.filter((c, i) => i > 0 && calls[i - 1].waits).length;
}

/**
 * The token report of one sprint, from Claude Code transcripts: a row for each part, with its weighted tokens,
 * raw tokens, model calls, share, and what it bought. A part with tokens and nothing bought is marked `waste?`.
 * Each subagent with no row of its own is in "Other subagents"; the total is the sum of the rows. Below the
 * table: the rework, with no share, the waits, and the times of the verify runs (`runTimeLines`).
 */
export async function tokens(root, sprint, files) {
  const { auditFiles, category, WAIT_MS } = await import("../bench/lib/token-audit.mjs");
  const a = auditFiles(files);
  const lockPath = join(root, sprintDir(sprint), "LOCK.json");
  const lock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : { checks: [], added: [] };
  const logPath = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  const runs = existsSync(logPath) ? lines(readFileSync(logPath, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint) : [];
  const OWN = ["lead", "writer", "checks", "reviewer"];
  const others = Object.keys(a.byRole).filter((r) => !OWN.includes(r));
  // [weighted, raw, model calls] of some roles. Raw = input + output + cache read + cache write.
  const of = (...roles) => roles.map((k) => a.byRole[k]).filter(Boolean).reduce(([w, raw, n], r) => [w + r.weighted, raw + r.input + r.output.tokens + r.cacheRead + r.cacheWrite, n + r.calls], [0, 0, 0]).map(Math.round);
  const checks = lock.checks.length + lock.added.length;
  const stops = runs.filter((r) => r.result === "fail" || r.result === "blocked").length;
  const tamper = runs.filter((r) => r.result === "tamper").length;
  const rows = [
    // A Lead row only when the lead has tokens: with no writer subagent, the main session is the writer.
    ...(of("lead")[0] > 0 ? [["Lead", of("lead"), "the branch, the lock, the writer's start and verify", true]] : []),
    ["Writer", of("writer"), "the delivery", true],
    ["Author", of("checks"), `${checks} checks, each failing before the work`, checks > 0],
    ["Cross-examination", of("reviewer"), `${lock.added.length} findings kept as checks, ${lock.dropped ?? 0} dropped`, lock.added.length > 0],
    ["Gate", [0, 0, 0], `${stops} stops where verify did not pass, ${tamper} tamper refusals`, true],
    ...(others.length ? [["Other subagents", of(...others), `${others.length} subagents whose role is not known`, true]] : []),
  ];
  const sum = rows.reduce((t, [, n]) => t.map((x, i) => x + n[i]), [0, 0, 0]);
  const share = (w) => `${Math.round((w / (sum[0] || 1)) * 100)}%`;
  const long = a.cacheAfterWait;
  const main = a.byRole.lead ? "Lead" : "Main-session";
  return ["| Part | Tokens | Raw tokens | Calls | Share | What it bought |", "| --- | ---: | ---: | ---: | ---: | --- |",
    ...rows.map(([part, [w, raw, n], bought, worth]) => `| ${part} | ${w} | ${raw} | ${n} | ${share(w)} | ${bought}${w > 0 && !worth ? " \`waste?\`" : ""} |`),
    `| Total | ${sum[0]} | ${sum[1]} | ${sum[2]} | 100% | |`,
    "",
    `Rework (in the writer's tokens): ${Math.round(a.tokensAfterFirstFailedFix)} weighted tokens after the first failed fix`,
    `${main} calls after a sleep or a wait for CI: ${mainCallsAfterWait(files, category)}`,
    `Calls after a wait longer than the cache keeps (over ${WAIT_MS / 60_000} minutes): ${long.length} calls, ${long.reduce((t, c) => t + c.cacheWrite, 0)} cache-write tokens`, ...runTimeLines(runs)].join("\n");
}

/** The `.md` files under `dir`, as paths relative to `base`. */
const mdFiles = (base, dir) => !existsSync(join(base, dir)) ? [] : readdirSync(join(base, dir), { recursive: true }).map(String).filter((f) => f.endsWith(".md")).map((f) => relative(base, join(base, dir, f)).split("\\").join("/"));

/**
 * How often agents opened each skill file and each approach: the project's `skills/` (else the plugin's, two folders
 * above this file) and its `.onus/approaches/`. One open is a `Read` of the file, a `Skill` call that loads the
 * SKILL.md, or a Bash command that names its path. Each tool call counts once, across all the transcripts.
 */
export function opened(root, files) {
  const plugin = existsSync(join(root, "skills")) ? root : join(dirname(fileURLToPath(import.meta.url)), "..");
  const known = [...mdFiles(plugin, "skills"), ...mdFiles(root, ".onus/approaches")].sort();
  const counts = new Map(known.map((f) => [f, 0]));
  const seen = new Set();
  for (const file of files) for (const row of lines(readFileSync(file, "utf8"))) {
    let e; try { e = JSON.parse(row); } catch { continue; }
    for (const b of Array.isArray(e.message?.content) ? e.message.content : []) {
      if (b.type !== "tool_use" || seen.has(b.id)) continue;
      seen.add(b.id);
      const path = `/${String(b.input?.file_path ?? "").split("\\").join("/")}`;
      const hit = (f) => (b.name === "Read" && path.endsWith(`/${f}`)) || (b.name === "Skill" && f === `skills/${String(b.input?.skill ?? "").split(":").pop()}/SKILL.md`)
        || (b.name === "Bash" && String(b.input?.command ?? "").includes(f));
      for (const f of known) if (hit(f)) counts.set(f, counts.get(f) + 1);
    }
  }
  // A list, not a table: a reader of the token table finds its rows by their first cell.
  return ["Opened, each skill file and approach:", ...known.map((f) => `- ${f}${/(^|\/)approaches\/(?!INDEX\.md)/.test(f) ? " (approach)" : ""}: ${counts.get(f)}`)].join("\n");
}

/**
 * The prompt of the examiner (`onus examine`): the request, the evidence, the diff that the caller names (from the
 * common commit with `base` to HEAD: one request, or a whole sprint branch), the report of `onus probe` first when
 * there is one, and the rules of a finding. Returns { prompt, from, head, files, next }.
 */
export function examinePrompt(root, sprint, { base, report = [] }) {
  const dir = sprintDir(sprint);
  if (!existsSync(join(root, dir, "LOCK.json"))) throw new Stop(`${dir} is ${STATUS.open}: a finding is added to a locked request`);
  const from = tryGit(root, "merge-base", base, "HEAD");
  if (!from) throw new Stop(`no common commit with ${base}`);
  const head = git(root, "rev-parse", "HEAD");
  const files = gitPaths(root, "diff", "--name-only", from, head);
  const next = 1 + Math.max(0, ...readdirSync(join(root, dir)).map((f) => Number(/^(\d+)-/.exec(f)?.[1] ?? 0)));
  const skill = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "lead", "SKILL.md");
  const brief = existsSync(skill) ? /^## The author's brief\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync(skill, "utf8"))?.[1].replace(/^\s*Give this text[^\n]*\n/, "").trim() : null;
  const ev = existsSync(join(root, "evidence", `${sprint}.md`)) ? resultLine(readFileSync(join(root, "evidence", `${sprint}.md`), "utf8")) : null;
  const prompt = [
    `You are the examiner of the request ${sprint}. You have no writer context. Judge the work; fix nothing.`, "",
    "## The report of onus probe (read it first)", "",
    ...(report.length ? report : ["(no report: onus probe did not run)"]),
    "A file or a paragraph that no check depends on is the first place to look.", "",
    `## The diff: \`git diff ${from.slice(0, 12)} ${head.slice(0, 12)}\` (from ${base} to HEAD)`, "",
    ...(files.length ? files.map((f) => `- ${f}`) : ["(no file changes)"]), "",
    "## The request and the evidence", "",
    `- The request: ${dir}/REQUEST.md. The locked checks: ${dir}/.`,
    `- The evidence: evidence/${sprint}.md${ev ? ` (${ev})` : " (not there)"}.`, "",
    "## A finding", "",
    "- Look first for behaviour that no check covers, then at the code.",
    `- Each finding is one check in ${dir}/, named <n>-<name>.<ext> with <n> from ${next} (.mjs, .sh or .py), as "The author's brief" of the skill says: it states its level, and it must fail at HEAD now, because of the finding.`,
    "- Write no other file, and do not run onus lock. Then stop, and report each finding in one line with its check file.",
    ...(brief ? ["", "## The author's brief (its rules of a check; REQUEST.md and COVERAGE.md are there already)", "", brief] : []),
  ].join("\n");
  return { prompt, from, head, files, next };
}

/**
 * `onus examine <sprint> --base <ref>`: the report of `onus probe` on the sprints of the diff, then the prompt. With
 * `command` ($ONUS_EXAMINER), a shell command starts the examiner with the prompt in $ONUS_PROMPT; else the prompt is
 * printed for a subagent. Each run adds to evidence/<sprint>/examine.md how the examiner was started. The new check
 * files are listed, for `onus lock <sprint> --add <file>`. Onus names no model.
 */
export function examine(root, sprint, { base, command = null, setup = null, timeoutMs = 120_000, say = console.log } = {}) {
  const report = [];
  if (probe) probe.probe(root, touched(root, base).sprints, { runCheck, setup, timeoutMs, say: (l) => report.push(l) });
  const p = examinePrompt(root, sprint, { base, report });
  const dir = join(root, sprintDir(sprint));
  const before = new Set(readdirSync(dir));
  let exit = null;
  if (command) exit = spawnSync("sh", ["-c", command], { cwd: root, stdio: "inherit", env: { ...process.env, ONUS_PROMPT: p.prompt, ONUS_SPRINT: sprint } }).status;
  else say(p.prompt);
  const written = readdirSync(dir).filter((f) => !before.has(f) && /^\d+-/.test(f)).sort();
  const how = command ? `the command \`${command}\` (ONUS_EXAMINER), exit ${exit}` : "a subagent (ONUS_EXAMINER is not set; onus examine printed the prompt)";
  const file = join(root, "evidence", sprint, "examine.md");
  mkdirSync(dirname(file), { recursive: true });
  const was = existsSync(file) ? readFileSync(file, "utf8") : `# Examine: ${sprint}\n`;
  writeFileSync(file, `${was}\n## ${new Date().toISOString()}\n\n- The examiner: ${how}\n- The diff: from ${base} (${p.from.slice(0, 7)}) to ${p.head.slice(0, 7)}, ${p.files.length} files\n- The report of onus probe: ${report.length ? "in the prompt" : "none"}\n- Check files written: ${written.join(", ") || "none"}\n`);
  say(`examine: the examiner was ${how}. Evidence: evidence/${sprint}/examine.md`);
  for (const f of written) say(`  new check: ${sprintDir(sprint)}/${f}: onus lock ${sprint} --add ${f}`);
  return { ...p, report, command, exit, written, ok: !command || exit === 0 };
}

/** The words of a finding that is not kept: not true; true, and no check can fail for it; out of the request. */
export const DROP_WORDS = ["not-true", "no-check", "out-of-request"];

/**
 * `onus examine <sprint> --drop "<finding>" --why <word>`: one line in evidence/<sprint>/examine.md for a finding that
 * is not kept. A word that is not one of DROP_WORDS, or a finding that is empty or not one line, is refused, and the
 * file does not change.
 */
export function dropFinding(root, sprint, finding, why) {
  if (!DROP_WORDS.includes(why)) throw new Stop(`--why ${why ?? "(none)"}: the word is one of ${DROP_WORDS.join(", ")}`);
  const text = (finding ?? "").trim();
  if (!text || /[\r\n]/.test(text)) throw new Stop("--drop needs the finding in one line");
  const file = join(root, "evidence", sprint, "examine.md");
  mkdirSync(dirname(file), { recursive: true });
  const was = existsSync(file) ? readFileSync(file, "utf8") : `# Examine: ${sprint}\n\n`;
  const line = `- Dropped (${why}): ${text}`;
  writeFileSync(file, `${was}${was && !was.endsWith("\n") ? "\n" : ""}${line}\n`);
  return { file, line };
}

// `onus brief <sprint>`: the page of one request (plan, revision 13, item 1). It is made from facts only: the evidence
// file, the lock, the run log, git and evidence/<sprint>/decided.md. It writes no file and starts no model.
/** The four forms of the result, word for word. */
export const BRIEF_FORMS = { safe: "passed, safe to merge", look: (n) => `passed, look at ${n} things first`, blocked: "blocked, the owner decides", tamper: "tamper, do not merge" };
/** The most lines a part shows; the most characters in a line of the page. */
export const BRIEF_LINES = 5, BRIEF_WIDTH = 100;
/** A line of more than BRIEF_WIDTH characters: cut to BRIEF_WIDTH - 1, and the mark "…" as the last one. */
export const cutLine = (l) => ([...l].length > BRIEF_WIDTH ? `${[...l].slice(0, BRIEF_WIDTH - 1).join("")}…` : l);
/** The lines of a part: BRIEF_LINES at most, then `and N more: <where>`. */
export const limitPart = (items, where) => (items.length > BRIEF_LINES ? [...items.slice(0, BRIEF_LINES), `and ${items.length - BRIEF_LINES} more: ${where}`] : items);

/** The lines of the part `## <name>` of a markdown text, up to the next empty line or heading. */
function mdPart(text, name) {
  const rows = text.split("\n"), i = rows.indexOf(`## ${name}`);
  if (i < 0) return [];
  const out = [];
  for (const r of rows.slice(i + 1)) { if (r.startsWith("#")) break; if (r.trim()) out.push(r); else if (out.length) break; }
  return out;
}

/** The choices of decided.md: `- <path>:<line> | <choice> | <reason>` as a line of the page; a `- ` line not in that form as a fault. */
export function decidedLines(text) {
  const choices = [], faults = [];
  (text ?? "").split("\n").forEach((row, k) => {
    if (!row.startsWith("- ")) return;
    const f = row.slice(2).split(" | ").map((x) => x.trim());
    if (f.length !== 3 || f.some((x) => !x)) faults.push(`decided.md line ${k + 1} is not in the form`);
    else choices.push(f[0] === "-" ? `${f[1]} (${f[2]})` : `${f[0]}: ${f[1]} (${f[2]})`);
  });
  return { choices, faults };
}

/** The checks that did not pass, from the evidence (`### <file>: FAIL`, the project tests). */
const failedIn = (text) => [...text.matchAll(/^### (.+?): FAIL\b/gm)].map((m) => m[1]).concat(/^## Project tests: FAIL/m.test(text) ? ["project tests"] : []);

/** The `failing` of the last line of the sprint in the run log, or []. */
function lastFailing(root, sprint) {
  const path = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  return (existsSync(path) ? lines(readFileSync(path, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint).at(-1)?.failing : null) ?? [];
}

/** The command of `.onus/surface.md` that starts the project: its `Launch` line, or the first line under `## Launch`. */
export function launchLine(text) {
  const rows = (text ?? "").split("\n"), i = rows.findIndex((r) => /^[#\s*-]*Launch\b/i.test(r));
  if (i < 0) return null;
  const strip = (s) => s.trim().replace(/^`+|`+$/g, "").trim();
  const rest = strip(rows[i].replace(/^[#\s*-]*Launch\b[*_:]*/i, ""));
  return rest || rows.slice(i + 1).map(strip).find((r) => r && !r.startsWith("#")) || null;
}

/** "What changed": `<path> +<added> -<removed>` for each work file from `plan` to `head` (the work tree when null), the largest first. */
function changedLines(root, plan, head) {
  const out = tryGit(root, "diff", "--numstat", "-z", "-M", plan, ...(head ? [head] : []), "--", ".", ":(exclude)acceptance", ":(exclude)evidence");
  const rows = numstat(out).map((x) => ({ ...x, size: (Number(x.a) || 0) + (Number(x.r) || 0) }));
  return rows.sort((x, y) => y.size - x.size).map((x) => (x.a === "-" ? `${x.path} (binary)` : `${x.path} +${x.a} -${x.r}`));
}

/** "Try it": the Launch line, then a command for each check of the lock: surface checks, then test, then structure. */
function tryLines(root, sprint) {
  const lock = JSON.parse(readFileSync(join(root, sprintDir(sprint), "LOCK.json"), "utf8"));
  const rank = (f) => { const l = levelOf(join(root, sprintDir(sprint), f)); return l ? LEVELS.indexOf(l) : LEVELS.length; };
  const files = liveChecks(lock).map((c) => c.file).sort((a, b) => rank(a) - rank(b));
  const run = (f) => [...(RUNNERS[f.slice(f.lastIndexOf("."))] ?? []), `${RUNNERS[f.slice(f.lastIndexOf("."))] ? "" : "./"}${sprintDir(sprint)}/${f}`].join(" ");
  const launch = existsSync(join(root, ".onus", "surface.md")) ? launchLine(readFileSync(join(root, ".onus", "surface.md"), "utf8")) : null;
  return [...(launch ? [launch] : []), ...files.map(run)].map((c) => `\`${c}\``);
}

/**
 * The facts of the page of one request: its form, its "Look at these" (the source lines, not cut), its Next. With no
 * page (a fail, no evidence, evidence of another state), a Stop: one line, exit 1. `anyState` skips the work-state
 * test: on a sprint branch each request was verified at its own, earlier, work state (revision 13, item 2).
 */
export function briefFacts(root, sprint, { anyState = false } = {}) {
  const file = `evidence/${sprint}.md`, path = join(root, file);
  if (!existsSync(path)) throw new Stop(`brief: no ${file}. Run onus verify ${sprint}.`);
  const text = readFileSync(path, "utf8");
  const m = /^\*\*(\w+)(?:: (.*?))?\*\* · \d+ of \d+ checks pass · head (\w+)(\+changes)? · plan (\w+) · lock \w+$/m.exec(text);
  if (!m) throw new Stop(`brief: ${file} has no result line. Run onus verify ${sprint}.`);
  const [, result, note, head, dirty, plan] = m;
  if (!anyState && !text.split("\n").includes(stateLine(workState(root)))) throw new Stop(`brief: ${file} is of another work state. Run onus verify ${sprint}.`);
  if (result === "fail") throw new Stop(`brief: fail, these did not pass: ${failedIn(text).join(", ") || lastFailing(root, sprint).join(", ") || "see the evidence"}. Evidence: ${file}`);
  const decidedFile = `evidence/${sprint}/decided.md`;
  const decided = decidedLines(existsSync(join(root, decidedFile)) ? readFileSync(join(root, decidedFile), "utf8") : "");
  const look = [...mdPart(text, "No check proves these"), ...mdPart(text, "Voided checks"), ...decided.faults.map((f) => `- ${f}`)];
  const form = result === "pass" ? (look.length ? BRIEF_FORMS.look(look.length) : BRIEF_FORMS.safe) : BRIEF_FORMS[result] ?? result;
  const blocked = () => {
    const why = blockedReason(existsSync(join(root, sprintDir(sprint), "BLOCKED.md")) ? readFileSync(join(root, sprintDir(sprint), "BLOCKED.md"), "utf8") : "");
    if (why) return why;
    const still = lastFailing(root, sprint).length ? lastFailing(root, sprint) : failedIn(text);
    return `${note || "no progress"}; these still fail: ${still.join(", ") || "see the evidence"}`;
  };
  const next = result === "tamper" ? `Do not merge: ${(mdPart(text, "Tamper")[0] ?? "").replace(/^- /, "")}`
    : result === "blocked" ? `The owner decides: ${blocked()}`
    : look.length ? `Read the ${look.length} lines of "Look at these", then merge or ask for a change.` : "Merge the PR.";
  return { file, head, dirty, plan, decided, decidedFile, look, form, next };
}

/** The parts of a page as lines: a part with no line is not shown; each line is cut last. */
const pageLines = (parts) => parts.filter(([, rows]) => rows.length).flatMap(([name, rows], i) => [...(i ? [""] : []), `## ${name}`, "", ...rows]).map(cutLine);

/** The page of one request, as lines. With no page (a fail, no evidence, evidence of another state), a Stop: one line, exit 1. */
export function brief(root, sprint) {
  const { file, head, dirty, plan, decided, decidedFile, look, form, next } = briefFacts(root, sprint);
  const diffAt = dirty ? null : head;
  return pageLines([
    ["The result and the action", [`**${form}**`]],
    ["What changed", limitPart(changedLines(root, plan, diffAt), `git diff --stat ${plan}${diffAt ? ` ${diffAt}` : ""}`).map((l) => `- ${l}`)],
    ["Look at these", limitPart(look, file).map((l) => (l.startsWith("- ") ? l : `- ${l}`))],
    ["Decided for you", limitPart(decided.choices, decidedFile).map((l) => `- ${l}`)],
    ["Next", [next]],
    ["Try it", limitPart(tryLines(root, sprint), file).map((l) => `- ${l}`)],
  ]);
}

// `onus brief --sprint [--base <ref>]`: the page of a sprint branch (plan, revision 13, item 2). Each line is a line of
// the page of one request, with `<sprint>: ` before it; the page makes no line of its own.
/** The order of the forms, from the worst: tamper, blocked, look first, safe to merge. */
export const formRank = (form) => (form === BRIEF_FORMS.tamper ? 0 : form === BRIEF_FORMS.blocked ? 1 : form === BRIEF_FORMS.safe ? 3 : 2);

/** The requests of the branch: each sprint whose acceptance/<sprint>/LOCK.json the branch adds against `base`. */
export function sprintRequests(root, base) {
  const out = tryPaths(root, "diff", "--diff-filter=A", "--name-only", `${base}...HEAD`);
  if (out === null) throw new Stop(`brief: git cannot compare HEAD with the base ${base}`);
  return out.map((f) => /^acceptance\/([^/]+)\/LOCK\.json$/.exec(f)?.[1]).filter(Boolean);
}

/** Rows { sprint, line } as lines `- <sprint>: <line>`: BRIEF_LINES at most, then `and N more: <the evidence files of the rest>`. */
const sprintPart = (rows) => limitPart(rows.map((r) => `${r.sprint}: ${r.line}`), [...new Set(rows.slice(BRIEF_LINES).map((r) => `evidence/${r.sprint}.md`))].join(", ")).map((l) => `- ${l}`);

/**
 * The page of the sprint branch, as lines. The requests are in the order of their forms, the worst first. A request
 * with no page is worst of all: a Stop with its one line (exit 1), and no page.
 */
export function sprintBrief(root, { base = "main" } = {}) {
  const names = sprintRequests(root, base);
  if (!names.length) throw new Stop(`brief: this branch adds no acceptance/<sprint>/LOCK.json against ${base}`);
  const count = `(${names.length} ${names.length === 1 ? "request" : "requests"})`;
  const pages = names.map((sprint) => {
    try { return { sprint, ...briefFacts(root, sprint, { anyState: true }) }; } catch (e) {
      if (!(e instanceof Stop)) throw e;
      return { sprint, none: e.message.replace(/^brief: /, "") };
    }
  });
  const none = pages.find((p) => p.none);
  if (none) throw new Stop(`brief: ${none.sprint}: ${none.none} ${count}`);
  pages.sort((a, b) => formRank(a.form) - formRank(b.form));
  const [worst] = pages, sum = pages.reduce((n, p) => n + p.look.length, 0);
  const form = formRank(worst.form) === 2 ? BRIEF_FORMS.look(sum) : worst.form;
  return pageLines([
    ["The result and the action", [`**${form} ${count}**`, ...sprintPart(pages.map((p) => ({ sprint: p.sprint, line: p.form })))]],
    ["Look at these", sprintPart(pages.flatMap((p) => p.look.map((l) => ({ sprint: p.sprint, line: l.replace(/^- /, "") }))))],
    ["Next", [`${worst.sprint}: ${worst.next}`]],
  ]);
}

export function main(command, args, root, timeoutMs) {
  if (command === "examine" && args.includes("--drop")) {
    const finding = flag(args, "--drop"), why = flag(args, "--why"), [sprint] = args;
    if (!sprint || args.length !== 1) throw new Stop("usage: onus examine <sprint> --drop \"<finding>\" --why not-true|no-check|out-of-request");
    dropFinding(root, sprint, finding, why);
    console.log(`examine: dropped (${why}). Evidence: evidence/${sprint}/examine.md`);
    return 0;
  }
  if (command === "examine") {
    const base = flag(args, "--base"), setup = flag(args, "--setup"), [sprint] = args;
    if (!base || !sprint) throw new Stop("usage: onus examine <sprint> --base <ref> [--setup \"<command>\"]   the examiner is $ONUS_EXAMINER, else a subagent");
    return examine(root, sprint, { base, command: process.env.ONUS_EXAMINER || null, setup, timeoutMs }).ok ? 0 : 1;
  }
  if (command === "tokens") {
    const [sprint, ...files] = args;
    if (!sprint || !files.length || !files.every((f) => existsSync(f))) throw new Stop("usage: onus tokens <sprint> <transcript.jsonl>...  Give the transcript files of the sprint's session and of its subagents.");
    return tokens(root, sprint, files).then((table) => { console.log(`${table}\n\n${opened(root, files)}`); return 0; });
  }
  if (command === "brief") {
    const all = flag(args, "--sprint", false), base = flag(args, "--base"), [sprint] = args;
    if (all ? args.length : !sprint || args.length !== 1 || base) throw new Stop("usage: onus brief <sprint> | onus brief --sprint [--base <ref>]");
    console.log((all ? sprintBrief(root, { base: base ?? "main" }) : brief(root, sprint)).join("\n"));
    return 0;
  }
  throw new Stop(`no command ${command}`);
}
