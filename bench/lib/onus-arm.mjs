// What a trial shows about Onus after the runtime exits: for the arm `onus`,
// whether the method ran and how its claims count; for `none` and `prompt`,
// whether a file of Onus was read all the same (a plugin or skill of the
// user's own configuration). See bench/README.md, "Arms".
import { existsSync, readdirSync, readFileSync } from "node:fs";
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

/**
 * Whether the method ran in a trial of `onus`: a lock exists, the commit that
 * first holds each lock (its plan commit) is an ancestor of each work commit
 * (a commit since `base` that changes a file outside `acceptance/` and
 * `evidence/`, on any branch), and `onus verify` ran one time or more (the run
 * log, a tool call in a transcript, or an evidence file of a locked sprint).
 */
export function methodRanOnus(dir, base, { runs = 0, transcripts = [] } = {}) {
  const git = (...args) => run("git", args, { cwd: dir });
  const sprints = lockedSprints(dir);
  const plans = sprints.map((s) => git("log", "--all", "--diff-filter=A", "--format=%H", "--", `acceptance/${s}/LOCK.json`).stdout.trim().split("\n").filter(Boolean).pop() ?? null);
  const work = git("rev-list", "--all", `^${base}`, "--", ".", ":(exclude)acceptance", ":(exclude)evidence").stdout.trim().split("\n").filter(Boolean);
  const committed = plans.length > 0 && plans.every(Boolean);
  const planFirst = committed && work.every((c) => plans.some((p) => git("merge-base", "--is-ancestor", p, c).code === 0));
  const calls = verifyCalls(transcripts);
  const evidence = sprints.filter((s) => existsSync(join(dir, "evidence", `${s}.md`))).length;
  const verifyRan = runs + calls + evidence > 0;
  return { ran: sprints.length > 0 && planFirst && verifyRan, sprints, lock: sprints.length > 0, planFirst, verifyRan, verifyCalls: calls };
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
