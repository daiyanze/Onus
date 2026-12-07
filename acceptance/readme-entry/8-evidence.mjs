// level: structure
// Criterion 8, in README.md and README.zh-CN.md: the section "Evidence" (in README.zh-CN.md, the section at the
// same place).
// - It gives the numbers of VALIDATION.md, "The core now", as the file has them now: the count of evidence files
//   ("<n> files, one for each sprint") and the count of locked checks that pass ("<n> of <m> locked checks pass").
//   Each number is in the section as a number of its own.
// - It links to VALIDATION.md and to the folder evidence/.
// - README.md: it names three or more of the four things that "The core now" says are not run or not verified, each
//   in a paragraph, list item or table row with "not run", "not verified", "no run", "not confirmed", "unverified"
//   or "not shown": the trial runs of `onus run` ("onus run"); the first night, or if the core removes false done
//   ("first night", "false done"); the CI check in CI ("CI"); another repository, model or runtime ("another" or
//   "other" with repository, model or runtime).
// - README.zh-CN.md: the same count of paragraphs, list items and table rows as README.md.
// The check cannot see that the summary is short, or that its other words are what VALIDATION.md shows.
import { EN, ZH, fail, fixture, layout, links, ok, prose, read, resolve, units } from "./lib.mjs";

const NAME = "Evidence";
const L = layout("there is no summary of the evidence", NAME);
const v = read("VALIDATION.md");
const core = v.slice(v.indexOf("## The core now"), v.indexOf("\n## ", v.indexOf("## The core now") + 5)).replace(/\s+/g, " ");
const files = core.match(/Measured: (\d+) files, one for each sprint/);
const checks = core.match(/(\d+) of (\d+) locked checks pass/);
if (!files || !checks) fixture('VALIDATION.md, "The core now", has no count of evidence files or of locked checks');
if (!/Not run:/.test(core) || !/Not verified:/.test(core)) fixture('VALIDATION.md, "The core now", has no "Not run" or "Not verified" line');
const TOPICS = [["the trial runs of onus run", /\bonus run\b/], ["the first night (false done)", /first night|false done/i], ["the CI check in CI", /\bCI\b/], ["another repository, model or runtime", /\b(an)?other (repositor|model|runtime)/i]];
const NOT = /\bnot (been |yet )?(run|verified|confirmed|shown|tried|tested)\b|\bno (\w+ )?run\b|\bunverified\b|\bnever (been )?run\b/i;

const problems = [];
for (const [file, key] of [[EN, "en"], [ZH, "zh"]]) {
  const s = L[key][NAME];
  const p = (m) => problems.push(`${file}, "${s.heading}": ${m}`);
  const numbers = new Set(prose(s.body).match(/\d+/g) || []);
  if (!numbers.has(files[1])) p(`no count of evidence files (${files[1]}, VALIDATION.md)`);
  if (!numbers.has(checks[1]) || !numbers.has(checks[2])) p(`no count of locked checks that pass (${checks[1]} of ${checks[2]}, VALIDATION.md)`);
  const to = links(s.body).map((l) => resolve(file, l.target)).filter((r) => r.kind === "file").map((r) => r.path);
  if (!to.includes("VALIDATION.md")) p("no link to VALIDATION.md");
  if (!to.includes("evidence")) p("no link to the folder evidence/");
}
const u = units(L.en[NAME].body);
const named = TOPICS.filter(([, re]) => u.some((x) => re.test(x) && NOT.test(x)));
if (named.length < 3) problems.push(`${EN}, "${NAME}": ${named.length} of the things that VALIDATION.md says are not verified or not run (${named.map((t) => t[0]).join(", ") || "none"}); three or more of: ${TOPICS.map((t) => t[0]).join(", ")}`);
const z = units(L.zh[NAME].body);
if (z.length !== u.length) problems.push(`${ZH}, "${L.zh[NAME].heading}": ${z.length} paragraphs, list items and table rows; ${EN} has ${u.length}`);
if (problems.length) fail(problems.join("; "));
ok(`"Evidence" of each README gives the numbers of VALIDATION.md (${files[1]} evidence files, ${checks[1]} of ${checks[2]} locked checks pass) and links to VALIDATION.md and evidence/; README.md names ${named.length} things that are not verified or not run: ${named.map((t) => t[0]).join(", ")}`);
