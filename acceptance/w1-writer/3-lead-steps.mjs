// Criterion (points 1 and 3): the steps of skills/onus/SKILL.md are the lead's:
// branch, workflow, start the author, `onus lock`, start the writer (with
// writer.md), `onus verify`, merge, reply, in this order. The build left
// SKILL.md: no step does the work in small commits or pushes. SKILL.md stays at
// 80 lines at most, and the author's brief stays in it. Folded in, true before
// the work: the 80-line limit and the author's brief.
import { SKILL, WRITER, fail, lineCount, leadSteps, ok, read, section } from "./lib.mjs";

const text = read(SKILL);
const n = lineCount(text);
if (n > 80) fail(`${SKILL} has ${n} lines; 80 at most`);
const brief = section(text, "The author's brief");
if (!brief) fail(`${SKILL} has no section "## The author's brief": the author's brief must stay there`);
if (!/acceptance\/<sprint>\//.test(brief) || !/COVERAGE\.md/.test(brief)) fail(`the author's brief in ${SKILL} no longer names acceptance/<sprint>/ and COVERAGE.md`);

const { list } = leadSteps();
const at = (re, from = 0) => { const i = list.findIndex((s, k) => k >= from && re.test(s)); return i < 0 ? null : i; };
const order = [];
const step = (name, re, from) => { const i = at(re, from); if (i === null) fail(`no step of ${SKILL}${from ? ` at or after step ${from + 1}` : ""} does this: ${name}`); order.push([name, i]); return i; };
const b = step("make the branch", /\bbranch\b/i);
const w = step("pick the workflow", /\bworkflow\b/i, b);
const a = step("start the author", /\bauthor\b/i, w);
const l = step("run onus lock", /\bonus lock\b/, a);
const s = step("start the writer with writer.md", /writer\.md/, l);
const v = step("run onus verify", /\bonus verify\b/, s);
const m = step("merge", /\bmerg/i, v);
step("reply", /\brepl(y|ies)\b|\breport/i, m);
const build = list.findIndex((x) => /\bsmall commits\b|\bpush(es|ed)?\b/i.test(x) && !/writer\.md/.test(x));
if (build >= 0) fail(`step ${build + 1} of ${SKILL} still does the build or the delivery (small commits, push), which move to ${WRITER}: "${list[build].slice(0, 100)}..."`);
ok(`${SKILL} (${n} lines, 80 at most, the author's brief still in it) has the lead's steps in order: ${order.map(([k, i]) => `${k} (${i + 1})`).join(", ")}; no step builds or pushes`);
