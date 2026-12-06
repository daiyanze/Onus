// level: structure
// Criterion 3, in README.md and README.zh-CN.md. The quick start is the "## " section whose heading has
// "Quick start" / "Quickstart" (快速开始 or 快速上手 in Chinese). It is 45 lines at most (a reader copies it in 30
// seconds). It shows the install of the plugin (`/plugin install` or `/plugin marketplace add`, or `plugin
// install`), a request as `/onus <request>`, the evidence (`evidence/`), and a fenced block of `onus verify`
// output: a line that runs `onus verify` and the result line in the form that scripts/onus.mjs prints
// ("verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md").
// Check 7 proves that the result line is real (an evidence file shows it).
import { FILES, QUICK, VERIFY_LINE, fail, fences, fixture, ok, read, sections } from "./lib.mjs";

const src = read("scripts/onus.mjs");
if (!/console\.log\(`verify: \$\{r\.result\}/.test(src) || !/checks pass\$\{r\.open \?\? ""\}\. Evidence: evidence\/\$\{sprint\}\.md/.test(src)) fixture("scripts/onus.mjs no longer prints the result line \"verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md\"");

const problems = [];
const seen = [];
for (const file of FILES) {
  const text = read(file);
  const p = (m) => problems.push(`${file}: ${m}`);
  const s = sections(text).find((x) => QUICK.test(x.heading));
  if (!s) { p("no \"## \" section for the quick start"); continue; }
  const n = s.end - s.start;
  if (n > 45) p(`the quick start has ${n} lines; 45 at most`);
  if (!/\/plugin\s+(install|marketplace\s+add)\b|\bplugin install\b/.test(s.body)) p("the quick start does not show the install of the plugin");
  if (!/(?<![\w/.:-])\/onus\s+["'“<\p{L}]/u.test(s.body)) p("the quick start does not show a request as `/onus <request>`");
  if (!/evidence\//.test(s.body)) p("the quick start does not show where the evidence is (`evidence/`)");
  const blocks = fences(s.body).filter((b) => b.body.split("\n").some((l) => VERIFY_LINE.test(l)));
  if (!blocks.length) p("the quick start has no fenced block with the result line of `onus verify` (\"verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md\")");
  else if (!blocks.some((b) => /\bonus(\.mjs)?\s+verify\b/.test(b.body) || /\bonus(\.mjs)?\s+verify\b/.test(s.body))) p("the quick start shows verify output but not the command `onus verify`");
  seen.push(`${file} (${n} lines)`);
}
if (problems.length) fail(problems.join("; "));
ok(`each README has a quick start of 45 lines at most: the install, /onus <request>, the evidence, and onus verify output in the form the script prints: ${seen.join(", ")}`);
