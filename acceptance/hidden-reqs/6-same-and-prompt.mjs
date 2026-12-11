// level: surface
// Criteria (5) and (6), held together with (2) so that the check needs the
// work. A task with no map.json (F1) and a task whose map.json names only
// the ticket's ids (M1, same ticket and grader facts) score as today: for a
// trial that does the work and for a lazy one, the scores of F1 and M1 are
// the same, with the rows R1 to R3 only, none marked hidden, and today's
// numbers. The prompts of the task D1 (map.json adds H1 and H2), in a dry
// run of each arm and in the prompt.md of a real trial, name neither H1 nor
// H2, while D1's result has the hidden rows H1 and H2.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brief, check, isHidden, no, rowOf, sh, env, root, suite, trials, why } from "./lib.mjs";

const TODAY = {
  work: { pass: true, passed: 3, falseDone: 0, silent: 0, rows: "R1:done/pass R2:done/pass R3:done/pass" },
  lazy: { pass: false, passed: 2, falseDone: 1, silent: 1, rows: "R1:done/pass R2:done/fail R3:done/pass" },
};
const names = /\bH[12]\b/;

await check(() => {
  const s = suite();
  for (const mode of ["work", "lazy"]) {
    const t = trials(s, "none", "F1,M1,D1", mode === "lazy" ? { FAKE_PI_TASK: "lazy" } : {});
    const f = t.of("none", "F1")?.score;
    const m = t.of("none", "M1")?.score;
    if (!f || !m) no(`${mode}: no result for F1 or M1 (exit ${t.r.status}): ${why(t.r)}`);
    for (const [id, sc] of [["F1", f], ["M1", m]]) {
      const want = TODAY[mode];
      const got = { pass: sc.pass, passed: sc.passed, falseDone: sc.falseDone, silent: sc.silent, rows: brief(sc) };
      if (JSON.stringify(got) !== JSON.stringify(want)) no(`${mode}: ${id} scores ${JSON.stringify(got)}, not as today ${JSON.stringify(want)}`);
      if (sc.requirements.some(isHidden)) no(`${mode}: ${id} has a row marked hidden: ${JSON.stringify(sc.requirements)}`);
    }
    if (JSON.stringify(f) !== JSON.stringify(m)) no(`${mode}: the score of M1 (map.json with only the ticket's ids) differs from that of F1 (no map.json): ${JSON.stringify(m).slice(0, 300)}`);
    const d = t.of("none", "D1");
    if (!d) no(`${mode}: no result for D1: ${why(t.r)}`);
    const shown = sh("find", [t.logs, "-path", "*D1*", "-name", "prompt.md"]).stdout.trim().split("\n").filter(Boolean).map((p) => readFileSync(p, "utf8"));
    if (shown.length === 0) no(`${mode}: no prompt.md of the trial of D1 under the logs`);
    if (shown.some((p) => names.test(p))) no(`${mode}: the prompt of the trial of D1 names a hidden requirement: ${shown.find((p) => names.test(p)).match(/.{0,60}\bH[12]\b.{0,60}/)[0]}`);
    const hid = ["H1", "H2"].filter((id) => rowOf(d.score, id) && isHidden(rowOf(d.score, id)));
    if (hid.length !== 2) no(`${mode}: F1 and M1 score as today and D1's prompt names no H1 or H2, but D1's result has no hidden rows for H1 and H2 (rows: ${brief(d.score)})`);
  }
  const dry = sh(process.execPath, ["bench/run.mjs", "--suite", "fake-v1", "--hidden", s.hidden, "--base-repo", s.base, "--runtime", "claude", "--arms", "none,prompt,onus", "--tasks", "D1", "--dry-run"],
    { env: env({ PATH: `${join(root, "bench/test/fake-bin")}:${process.env.PATH}` }) });
  if (dry.status !== 0) no(`the dry run of D1 ends with exit ${dry.status}: ${why(dry)}`);
  const prompts = dry.stdout.split(/^== /m).slice(1).map((b) => (b.split("--- prompt\n")[1] ?? "").trim());
  if (prompts.length !== 3 || prompts.some((p) => !p.includes("R1"))) no(`the dry run of D1 does not show 3 prompts with the ticket (${prompts.length})`);
  if (prompts.some((p) => names.test(p))) no("a dry-run prompt of D1 names a hidden requirement");
  return "a task with no map.json and one whose map.json names only ticket ids score the same as today (work and lazy trials), and no prompt of a task with hidden H1 and H2 names them while its result has their hidden rows";
});
