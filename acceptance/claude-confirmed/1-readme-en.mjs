// Criterion: README.md marks the Claude Code loop of `onus run` as confirmed,
// and Codex stays not confirmed (folded in: it holds before the work).
// What a reader sees: the "Supported agents" row of Claude Code says the loop
// is confirmed; no line outside the table says that `onus run` is not
// confirmed, or not run, on Claude Code; the Codex row still says not confirmed.
import { CC, CODEX, RUN, enClauses, enConfirm, enNegConfirm, enNotRun, enSentences, fail, fixture, ok, prose, read, row } from "./lib.mjs";

const F = "README.md";
const text = read(F);
const cc = row(text, "Claude Code");
const cx = row(text, "Codex");
if (!cc || !cx) fixture(`${F} has no "Supported agents" row for Claude Code or Codex`);

const problems = [];
if (enNegConfirm.test(cc)) problems.push(`the Claude Code row still says "${cc.match(enNegConfirm)[0]}"`);
const ccRun = enSentences(cc).filter((s) => RUN.test(s));
if (!ccRun.length) problems.push("the Claude Code row no longer names `onus run`");
else if (!ccRun.some((s) => enConfirm.test(s) && !enNegConfirm.test(s))) problems.push("no sentence of the Claude Code row says the loop of `onus run` is confirmed");

for (const c of enClauses(prose(text))) {
  const neg = enNegConfirm.test(c) || enNotRun.test(c);
  if (!neg) continue;
  if (!(RUN.test(c) || /\btrial/i.test(c))) continue;
  if (CC.test(c) || !CODEX.test(c)) problems.push(`a line outside the table still says the Claude Code loop is not confirmed or not run: "${c.trim()}"`);
}

// Codex stays not confirmed.
if (!enNegConfirm.test(cx)) problems.push("the Codex row no longer says \"not confirmed\"");
for (const s of enSentences(cx)) if (RUN.test(s) && enConfirm.test(s) && !enNegConfirm.test(s)) problems.push(`the Codex row says \`onus run\` is confirmed: "${s.trim()}"`);
for (const c of enClauses(prose(text))) if (CODEX.test(c) && enConfirm.test(c) && !/\bnot\b|\bno\b/i.test(c)) problems.push(`a line says Codex is confirmed: "${c.trim()}"`);

if (problems.length) fail(`${F}: ${problems.join("; ")}`);
ok(`${F} marks the Claude Code loop of \`onus run\` as confirmed, and Codex stays not confirmed`);
