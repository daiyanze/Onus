// level: structure
// Criterion 5, in README.md and README.zh-CN.md: the section "Quick start" of the entry (in README.zh-CN.md, the
// section at the same place).
// - Its fenced blocks give the two install commands for Claude Code, each as a line of its own:
//   "/plugin marketplace add daiyanze/Onus" and "/plugin install onus@onus".
// - Its fenced blocks have one line, and only one, that starts with `/onus "` and ends with `"`.
// - It says what the user gets: a pull request ("pull request" or "PR"; 拉取请求 or 合并请求) with an evidence file
//   ("evidence"; 证据), in one paragraph, list item or table row.
// - From its heading to the line before the next heading, it has 40 lines at most (blank lines at its end do not
//   count).
import { EN, ZH, fail, fences, layout, ok, units } from "./lib.mjs";

const NAME = "Quick start";
const L = layout("the quick start is not that of the entry", NAME);
const INSTALL = ["/plugin marketplace add daiyanze/Onus", "/plugin install onus@onus"];
const problems = [];
const seen = [];
for (const [file, key] of [[EN, "en"], [ZH, "zh"]]) {
  const s = L[key][NAME];
  const p = (m) => problems.push(`${file}, "${s.heading}": ${m}`);
  const lines = fences(s.body).flatMap((b) => b.body.split("\n")).map((l) => l.trim());
  for (const c of INSTALL) if (!lines.includes(c)) p(`no line "${c}" in a fenced block`);
  const onus = lines.filter((l) => /^\/onus\s+["“].+["”]$/.test(l));
  if (onus.length !== 1) p(`${onus.length} lines \`/onus "<request>"\` in its fenced blocks; one`);
  const PR = /\bpull requests?\b|\bPRs?\b|拉取请求|合并请求/i, EV = /\bevidence\b|证据/i;
  if (!units(s.body).some((x) => PR.test(x) && EV.test(x))) p("it does not say that the user gets a pull request with an evidence file");
  const size = 1 + s.body.replace(/\s+$/, "").split("\n").length;
  if (size > 40) p(`${size} lines, more than 40`);
  seen.push(`${file} ${size} lines`);
}
if (problems.length) fail(problems.join("; "));
ok(`"Quick start" of each README gives the two install commands for Claude Code, one /onus "<request>" line and what the user gets (a pull request with an evidence file), in 40 lines at most: ${seen.join(", ")}`);
