// level: structure
// Criterion 7. A text check of README.md, with wide patterns; a unit is a paragraph, a list item or a table row
// (a table is also read as one unit).
// README.md states each limit in one unit or more:
// - the acceptance checks and the work are both written by agents ("agent", with "both", or with "check" and one
//   of work, code, implement);
// - the agent that writes the checks is a subagent with no context from the one that implements ("subagent", with
//   "no context", "without ... context", "does not see/share/get/have", "separate context", "fresh context",
//   "own context");
// - on the agent's machine a change to a frozen check is detected, not prevented ("detect...", with "prevent",
//   "stop" or "block" after not, n't, cannot, "rather than" or "but");
// - only the CI check as a required status stops a merge, and the repository owner sets it up one time ("required
//   status" with "merge"; "owner" with "one time", "once" or "one-time");
// - the Stop hook is optional ("Stop hook" with "optional");
// - `onus run` is not confirmed yet on Claude Code or Codex ("onus run", "Claude Code", "Codex" and "not
//   confirmed", "not yet confirmed" or "unconfirmed");
// - a pass means that the frozen checks passed, not that the code is correct ("pass" with "correct" and a "not").
// README.md and README.zh-CN.md do not call the check agent "independent" (no word that starts with "independen";
// no 独立), and do not say that the checks cannot be changed ("check(s) ... cannot/can't be changed, edited,
// modified, altered, tampered"; "cannot/can't change, edit, modify, alter, tamper with ... check"; 检查 with
// 无法/不能/不可/不可能 + 被? + 修改/更改/改动/篡改/编辑).
// README.zh-CN.md is not read for the limits: check 12 sees that it has the same parts. The check cannot see that
// each limit stands where the README makes the claim.
import { EN, ZH, fail, flat, ok, plain, prose, read, tables, units } from "./lib.mjs";

const text = read(EN);
const lines = text.split("\n");
const u = [...units(text), ...tables(text).map((t) => flat(plain(lines.slice(t.start, t.end).join(" "))))];
const NEG = /\b(not|never|cannot|can't|doesn't|does not|n't|rather than|but|instead of|without)\b/i;
const WANT = [
  ["the acceptance checks and the work are both written by agents", (x) => /\bagents?\b/i.test(x) && /\bchecks?\b/i.test(x) && (/\bboth\b/i.test(x) || /\b(work|code|implement\w*)\b/i.test(x)) && /\b(writ\w*|wrote)\b/i.test(x)],
  ["the agent that writes the checks is a subagent with no context from the one that implements", (x) => /\bsubagent\b/i.test(x) && /\bno (\w+\s+)?context\b|\bwithout (\w+\s+){0,4}context\b|\b(does not|doesn't|never|cannot) (see|share|get|have|read)\b|\b(separate|fresh|own|clean|new) context\b/i.test(x)],
  ["on the agent's machine a change to a frozen check is detected, not prevented", (x) => /\bdetect/i.test(x) && /\b(not|never|cannot|n't|rather than|but)\b[^.]{0,30}\b(prevent|stop|block)/i.test(x)],
  ["only the CI check as a required status stops a merge", (x) => /\brequired status\b/i.test(x) && /\bmerg/i.test(x)],
  ["the repository owner sets it up one time", (x) => /\bowner\b/i.test(x) && /\bone time\b|\bonce\b|\bone-time\b/i.test(x)],
  ["the Stop hook is optional", (x) => /\bStop hook\b/i.test(x) && /\boptional/i.test(x)],
  ["`onus run` is not confirmed yet on Claude Code or Codex", (x) => /\bonus run\b/.test(x) && /Claude Code/.test(x) && /Codex/.test(x) && /\bnot (yet )?confirmed\b|\bunconfirmed\b/i.test(x)],
  ["a pass means that the frozen checks passed, not that the code is correct", (x) => /\bpass/i.test(x) && /\bcorrect/i.test(x) && NEG.test(x)],
];
const problems = WANT.filter(([, test]) => !u.some(test)).map(([what]) => `${EN} does not state the limit: ${what}`);
const CANNOT = [
  /\bchecks?\b[^.\n]{0,40}\b(cannot|can't|can not|can never|unable to)\s+(be\s+)?(chang|edit|modif|alter|tamper)/i,
  /\b(cannot|can't|can not|can never|unable to)\s+(chang|edit|modif|alter|tamper with)\w*\s+((a|an|the|any|its|these|those|frozen|locked|acceptance)\s+)*checks?\b/i,
  /impossible to (chang|edit|modif|alter|tamper with)\w*\s+((a|an|the|any|its|these|those|frozen|locked|acceptance)\s+)*checks?\b/i,
];
for (const file of [EN, ZH]) {
  const seen = prose(read(file));
  const ind = seen.match(/\bindependen\w*|独立/i);
  if (ind) problems.push(`${file} uses the word "${ind[0]}"`);
  const no = units(read(file)).find((x) => CANNOT.some((re) => re.test(x)) || /检查[^。\n]{0,20}(无法|不能|不可|不可能)被?(修改|更改|改动|篡改|编辑)|(无法|不能|不可|不可能)(修改|更改|改动|篡改|编辑)[^。\n]{0,8}检查/.test(x));
  if (no) problems.push(`${file} says that the checks cannot be changed: ${JSON.stringify(no.slice(0, 120))}`);
}
if (problems.length) fail(problems.join("; "));
ok(`README.md states each limit (${WANT.map((w) => w[0]).join("; ")}); neither README says "independent" or that the checks cannot be changed`);
