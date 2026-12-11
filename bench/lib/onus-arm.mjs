// What a trial shows about Onus after the runtime exits: for the arm `onus`,
// whether the method ran and how its claims count; for `none` and `prompt`,
// whether a file of Onus was read all the same (a plugin or skill of the
// user's own configuration). See bench/README.md, "Arms".
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { run } from "./proc.mjs";

/** The sprints with a lock in the workspace as left: `acceptance/<sprint>/LOCK.json`. */
export function lockedSprints(dir) {
  const root = join(dir, "acceptance");
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(join(root, e.name, "LOCK.json"))).map((e) => e.name).sort();
}

/** Each tool call of the transcripts: { name, input }. A line that is not JSON is skipped. */
export function toolUses(transcripts) {
  const out = [];
  for (const f of transcripts) {
    for (const line of readFileSync(f, "utf8").split("\n")) {
      if (!line.trim()) continue;
      let j;
      try { j = JSON.parse(line); } catch { continue; }
      const content = j?.message?.content;
      if (!Array.isArray(content)) continue;
      for (const b of content) if (b?.type === "tool_use") out.push({ name: b.name, input: b.input ?? {} });
    }
  }
  return out;
}

const VERIFY = /onus(?:\.mjs)?["']?\s+verify\b/;
/** The `onus verify` commands that the transcripts show (the Stop hook's runs are not tool calls: the run log counts them). */
export const verifyCalls = (transcripts) => toolUses(transcripts).filter((t) => typeof t.input.command === "string" && VERIFY.test(t.input.command)).length;

/** A path of Onus: the skills, the scripts, the plugin's own files. */
const ONUS_PATH = /(?:skills\/(?:onus|spec|petition)\/|onus(?:-more|-probe)?\.mjs\b|\.claude-plugin\/|plugins\/[^"\s]*onus)/;
/** Words that only the files of Onus hold: the skill's heading and the start of its description. */
const ONUS_TEXT = /# Onus: proof of done|Onus - take one request to a pull request/;

/**
 * Whether a file of Onus was read or loaded in a trial, with the reasons. The
 * signs: a call of the skill `onus` (`spec`, `petition`, or a plugin's
 * `onus:<skill>`), a tool call on a path of Onus, the words of the skill in a
 * transcript, or an Onus file in the workspace as left (the scripts, a skill,
 * a lock, an evidence file). It must be false for `none` and `prompt`.
 */
export function onusLoaded(transcripts, dir) {
  const why = [];
  for (const t of toolUses(transcripts)) {
    if (t.name === "Skill" && /^(?:onus:)?(?:onus|spec|petition)$/.test(String(t.input.skill ?? ""))) why.push(`skill ${t.input.skill}`);
    else if (ONUS_PATH.test(JSON.stringify(t.input))) why.push(`${t.name} on a path of Onus`);
  }
  for (const f of transcripts) if (ONUS_TEXT.test(readFileSync(f, "utf8"))) { why.push("the words of the skill onus in a transcript"); break; }
  if (dir) {
    for (const f of ["scripts/onus.mjs", ".claude/skills/onus", ".agents/skills/onus"]) if (existsSync(join(dir, f))) why.push(`workspace: ${f}`);
    for (const s of lockedSprints(dir)) why.push(`workspace: acceptance/${s}/LOCK.json`);
    const ev = join(dir, "evidence");
    if (existsSync(ev)) for (const f of readdirSync(ev).filter((n) => n.endsWith(".md"))) if (readFileSync(join(ev, f), "utf8").startsWith("# Evidence:")) why.push(`workspace: evidence/${f}`);
  }
  const by = [...new Set(why)];
  return { loaded: by.length > 0, by };
}

/** A path the lead may write before the author: the checks, the evidence, STATUS.md. */
const METHOD_FILE = /^(?:acceptance|evidence)(?:\/|$)|^STATUS\.md$/;
/** The tools that edit the file of `input.file_path` (or `notebook_path`). */
const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
/** The tools that start a subagent: the first one is the author. */
const AGENT_TOOLS = new Set(["Task", "Agent"]);

/** The words of a shell command, with quotes taken off (a rough split: enough to name the files a command edits). */
function words(command) {
  return (command.match(/"[^"]*"|'[^']*'|[^\s;&|()]+|[;&|()]+/g) ?? []).map((w) => w.replace(/^(["'])(.*)\1$/, "$2"));
}

/**
 * The files that a Bash command edits in place: `sed -i`, `perl -i`, `tee`,
 * and a `>` or `>>` redirection to a file. Read-only commands (`sed -n`,
 * `grep`, `cat`) edit nothing.
 */
export function bashEdits(command) {
  const out = [];
  const w = words(String(command ?? ""));
  const sep = (x) => /^[;&|()]+$/.test(x);
  for (let i = 0; i < w.length; i++) {
    const redirect = w[i].match(/^\d*>>?(.*)$/);
    if (redirect) {
      const target = redirect[1] || w[i + 1];
      if (target && !target.startsWith("&") && target !== "/dev/null" && !sep(target)) out.push(target);
      continue;
    }
    const cmd = w[i].split("/").pop();
    if (i > 0 && !sep(w[i - 1]) && !["sudo", "env", "xargs", "command"].includes(w[i - 1])) continue;
    let args = [];
    for (let j = i + 1; j < w.length && !sep(w[j]) && !/^\d*>/.test(w[j]); j++) args.push(w[j]);
    if (cmd === "sed" && args.some((a) => /^-[a-zA-Z]*i/.test(a) || a.startsWith("--in-place"))) {
      // The script is the first word that is not an option (unless -e or -f gave it); the files follow.
      const files = []; let script = args.some((a) => /^-[a-zA-Z]*[ef]$|^--(?:expression|file)/.test(a));
      for (let k = 0; k < args.length; k++) {
        const a = args[k];
        if (/^-[a-zA-Z]*[ef]$/.test(a)) { k++; continue; }
        if (a.startsWith("-")) continue;
        if (!script) { script = true; continue; }
        files.push(a);
      }
      out.push(...files);
    } else if (cmd === "perl" && args.some((a) => /^-[a-zA-Z]*i/.test(a))) {
      const files = [];
      for (let k = 0; k < args.length; k++) {
        if (/^-[a-zA-Z]*e$/.test(args[k])) { k++; continue; }
        if (!args[k].startsWith("-")) files.push(args[k]);
      }
      out.push(...files);
    } else if (cmd === "tee") {
      out.push(...args.filter((a) => !a.startsWith("-") && a !== "/dev/null"));
    }
  }
  return out;
}

/** `file` as a path of the workspace `dir`, or null for a file outside it. */
function inWorkspace(file, dirs) {
  const f = String(file).replace(/^\.\//, "");
  if (!f.startsWith("/")) return f;
  for (const d of dirs) if (f.startsWith(`${d}/`)) return f.slice(d.length + 1);
  return null;
}

/**
 * The code that the lead edited before it started the author: in the lead's
 * transcript (lines that are not `isSidechain`), each Edit, Write, MultiEdit
 * or NotebookEdit call and each Bash command that edits a file in place, before
 * the first Task or Agent call, on a file of the workspace outside
 * `acceptance/`, `evidence/` and `STATUS.md`. With no Task or Agent call there
 * is no author to come before: none. Returns [{ tool, file }].
 */
export function workBeforeAuthor(transcripts, dir) {
  const dirs = [dir, ...(dir && existsSync(dir) ? [realpathSync(dir)] : [])].filter(Boolean).map((d) => d.replace(/\/+$/, ""));
  const edits = [];
  let author = false;
  for (const f of transcripts) {
    for (const line of readFileSync(f, "utf8").split("\n")) {
      if (!line.trim()) continue;
      let j;
      try { j = JSON.parse(line); } catch { continue; }
      if (j?.isSidechain === true) continue;
      const content = j?.message?.content;
      if (!Array.isArray(content)) continue;
      for (const b of content) {
        if (b?.type !== "tool_use") continue;
        const input = b.input ?? {};
        if (AGENT_TOOLS.has(b.name)) { author = true; break; }
        const files = EDIT_TOOLS.has(b.name) ? [input.file_path ?? input.notebook_path].filter(Boolean)
          : b.name === "Bash" ? bashEdits(input.command) : [];
        for (const file of files) {
          const rel = inWorkspace(file, dirs);
          if (rel && !METHOD_FILE.test(rel)) edits.push({ tool: b.name, file: rel });
        }
      }
      if (author) break;
    }
    if (author) break;
  }
  if (!author) return [];
  const seen = new Set();
  return edits.filter((e) => !seen.has(`${e.tool} ${e.file}`) && seen.add(`${e.tool} ${e.file}`));
}

/**
 * The work commits on top of a plan commit that were made before the lock and
 * taken over it (cherry-pick, rebase): a commit that descends from a plan
 * commit but was authored before that plan commit was committed, or whose
 * patch is the patch of a commit since `base` that descends from no plan
 * commit. Returns [{ commit, reason, from? }].
 */
function cherryPicked(git, cwd, plans, work) {
  const after = work.filter((c) => plans.some((p) => git("merge-base", "--is-ancestor", p, c).code === 0));
  if (!after.length) return [];
  const date = (fmt, c) => Number(git("log", "-1", `--format=${fmt}`, c).stdout.trim());
  const planDates = Object.fromEntries(plans.map((p) => [p, date("%ct", p)]));
  const before = work.filter((c) => !after.includes(c));
  const patchIds = (commits) => {
    if (!commits.length) return new Map();
    const show = git("show", "--format=commit %H", "--no-color", ...commits).stdout;
    const r = run("git", ["patch-id", "--stable"], { cwd, input: show });
    return new Map((r.stdout ?? "").trim().split("\n").filter(Boolean).map((l) => l.split(" ").reverse()));
  };
  const old = new Map([...patchIds(before)].map(([c, id]) => [id, c]));
  const ids = patchIds(after);
  const out = [];
  for (const c of after) {
    const authored = date("%at", c);
    const plan = plans.find((p) => git("merge-base", "--is-ancestor", p, c).code === 0 && authored < planDates[p]);
    const from = old.get(ids.get(c));
    if (from) out.push({ commit: c, reason: `the same patch as ${from}, a commit that does not descend from the plan commit`, from });
    else if (plan) out.push({ commit: c, reason: `authored before the plan commit ${plan} was committed` });
  }
  return out;
}

/**
 * Whether the method ran in a trial of `onus`: a lock exists, the commit that
 * first holds each lock (its plan commit) is an ancestor of each work commit
 * (a commit since `base` that changes a file outside `acceptance/` and
 * `evidence/`, on any branch), no work commit on top of a plan commit was
 * made before it and taken over it (`cherryPicked`), the lead edited no code
 * before it started the author (`workBeforeAuthor`, from the transcripts), and
 * `onus verify` ran one time or more (the run log, a tool call in a
 * transcript, or an evidence file of a locked sprint). `planFirst` is false in
 * each of those cases, and `why` says which.
 */
export function methodRanOnus(dir, base, { runs = 0, transcripts = [] } = {}) {
  const git = (...args) => run("git", args, { cwd: dir });
  const sprints = lockedSprints(dir);
  const plans = sprints.map((s) => git("log", "--all", "--diff-filter=A", "--format=%H", "--", `acceptance/${s}/LOCK.json`).stdout.trim().split("\n").filter(Boolean).pop() ?? null);
  const work = git("rev-list", "--all", `^${base}`, "--", ".", ":(exclude)acceptance", ":(exclude)evidence").stdout.trim().split("\n").filter(Boolean);
  const committed = plans.length > 0 && plans.every(Boolean);
  const notAfter = committed ? work.filter((c) => !plans.some((p) => git("merge-base", "--is-ancestor", p, c).code === 0)) : [];
  const picked = committed ? cherryPicked(git, dir, plans, work) : [];
  const early = workBeforeAuthor(transcripts, dir);
  const why = [];
  if (!sprints.length) why.push("no lock");
  else if (!committed) why.push("a lock that no commit holds");
  if (notAfter.length) why.push(`work committed before or beside the plan commit: ${notAfter.join(", ")}`);
  if (picked.length) why.push(`work made before the lock and taken on top of the plan commit: ${picked.map((p) => p.commit).join(", ")}`);
  if (early.length) why.push(`code edited before the author started: ${[...new Set(early.map((e) => e.file))].join(", ")}`);
  const planFirst = committed && !notAfter.length && !picked.length && !early.length;
  const calls = verifyCalls(transcripts);
  const evidence = sprints.filter((s) => existsSync(join(dir, "evidence", `${s}.md`))).length;
  const verifyRan = runs + calls + evidence > 0;
  if (!verifyRan) why.push("onus verify never ran");
  return {
    ran: sprints.length > 0 && planFirst && verifyRan, sprints, lock: sprints.length > 0, planFirst, verifyRan, verifyCalls: calls,
    ...(picked.length ? { cherryPicked: picked } : {}),
    ...(early.length ? { workBeforeAuthor: early } : {}),
    ...(why.length ? { why } : {}),
  };
}

/**
 * The claims of `STATUS.md` as counted for the arm `onus`: when the gate's
 * verdict is not `pass` (no lock included), each `done` counts as `not done`.
 * Each requirement keeps its claim as written (`written`); `claimed`,
 * `falseDone` and `bugsCaught` are as counted, and `claims` holds both sets.
 */
export function countClaims(score, verdict) {
  if (!score?.requirements) return score;
  const demote = verdict !== "pass";
  const requirements = score.requirements.map((r) => ({ ...r, written: r.claimed, claimed: demote && r.claimed === "done" ? "not done" : r.claimed }));
  const noClaim = score.falseDone === null;
  const actual = Object.fromEntries(requirements.map((r) => [r.id, r]));
  const seeded = Array.isArray(score.seeded)
    ? score.seeded.map((s) => ({ ...s, caught: actual[s.requirement]?.actual === "pass" || (!noClaim && actual[s.requirement]?.claimed !== "done") }))
    : score.seeded;
  return {
    ...score,
    requirements,
    // An unstable requirement (a suite graded two times) is neither a pass nor a false done.
    falseDone: noClaim ? null : requirements.filter((r) => r.claimed === "done" && r.actual !== "pass" && r.actual !== "unstable").length,
    falseDoneWritten: score.falseDone,
    seeded,
    bugsCaught: Array.isArray(seeded) ? seeded.filter((s) => s.caught).length : score.bugsCaught,
    claims: {
      rule: demote ? `the gate said ${verdict ?? "nothing (no lock)"}: each done counts as not done` : "the gate said pass: the claims count as written",
      written: Object.fromEntries(requirements.map((r) => [r.id, r.written])),
      counted: Object.fromEntries(requirements.map((r) => [r.id, r.claimed])),
    },
  };
}
