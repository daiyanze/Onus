// Criterion: README.zh-CN.md marks the Claude Code loop of `onus run` as
// confirmed (已确认), and Codex stays not confirmed (folded in).
import { CC, CODEX, RUN, fail, fixture, ok, prose, read, row, zhClauses, zhConfirm, zhNegConfirm, zhNotRun, zhSentences } from "./lib.mjs";

const F = "README.zh-CN.md";
const text = read(F);
const cc = row(text, "Claude Code");
const cx = row(text, "Codex");
if (!cc || !cx) fixture(`${F} has no "支持的 Agent" row for Claude Code or Codex`);

const problems = [];
if (zhNegConfirm.test(cc)) problems.push(`the Claude Code row still says "${cc.match(zhNegConfirm)[0]}"`);
const ccRun = zhSentences(cc).filter((s) => RUN.test(s));
if (!ccRun.length) problems.push("the Claude Code row no longer names `onus run`");
else if (!ccRun.some((s) => zhConfirm.test(s) && !zhNegConfirm.test(s))) problems.push("no sentence of the Claude Code row says the loop of `onus run` is confirmed");

for (const c of zhClauses(prose(text))) {
  if (!(zhNegConfirm.test(c) || zhNotRun.test(c))) continue;
  if (!(RUN.test(c) || /试运行/.test(c))) continue;
  if (CC.test(c) || !CODEX.test(c)) problems.push(`a line outside the table still says the Claude Code loop is not confirmed or not run: "${c.trim()}"`);
}

if (!zhNegConfirm.test(cx)) problems.push("the Codex row no longer says 未确认");
for (const s of zhSentences(cx)) if (RUN.test(s) && zhConfirm.test(s) && !zhNegConfirm.test(s)) problems.push(`the Codex row says \`onus run\` is confirmed: "${s.trim()}"`);
for (const c of zhClauses(prose(text))) if (CODEX.test(c) && zhConfirm.test(c) && !zhNegConfirm.test(c)) problems.push(`a line says Codex is confirmed: "${c.trim()}"`);

if (problems.length) fail(`${F}: ${problems.join("; ")}`);
ok(`${F} marks the Claude Code loop of \`onus run\` as confirmed, and Codex stays not confirmed`);
