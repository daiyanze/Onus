// Criterion: docs/reference.md marks the Claude Code loop of `onus run` as
// confirmed: the Probe cell of the Claude Code row of "Runtimes for `onus run`"
// says confirmed, and no line says it is not. The Codex row stays not
// confirmed (folded in).
import { CC, enClauses, enConfirm, enNegConfirm, fail, fixture, ok, prose, read } from "./lib.mjs";

const F = "docs/reference.md";
const text = read(F);
const start = text.search(/^## Runtimes for `onus run`/m);
if (start < 0) fixture(`${F} has no part "Runtimes for \`onus run\`"`);
const rest = text.slice(start + 3);
const end = rest.search(/^## /m);
const part = end < 0 ? rest : rest.slice(0, end);

const rowOf = (name) => part.split("\n").find((l) => new RegExp(`^\\|\\s*${name}\\s*\\|`).test(l));
const lastCell = (r) => r.split("|").map((c) => c.trim()).filter(Boolean).pop();
const cc = rowOf("Claude Code");
const cx = rowOf("Codex");
if (!cc || !cx) fixture(`${F}: the runtimes table has no row for Claude Code or Codex`);

const problems = [];
const ccProbe = lastCell(cc);
if (!enConfirm.test(ccProbe) || enNegConfirm.test(ccProbe)) problems.push(`the Probe cell of Claude Code says "${ccProbe}"`);
for (const c of enClauses(prose(text))) if (CC.test(c) && enNegConfirm.test(c)) problems.push(`a line says Claude Code is not confirmed: "${c.trim()}"`);
const cxProbe = lastCell(cx);
if (!enNegConfirm.test(cxProbe)) problems.push(`the Probe cell of Codex no longer says not confirmed: "${cxProbe}"`);

if (problems.length) fail(`${F}: ${problems.join("; ")}`);
ok(`${F}: the Probe of Claude Code says "${ccProbe}", and Codex says "${cxProbe}"`);
