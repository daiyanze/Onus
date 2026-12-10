// level: structure
// Criterion: the writer puts the page of the request first in the PR body. writer.md (read at the end of the sprint,
// see span() in lib.mjs) has a unit of text that says the PR body starts with the output of `onus brief <sprint>`
// (the page of one request, not `--sprint`). writer.md stays at 40 lines at most.
import { BODY, FIRST, WRITER, fail, find, items, ok, quote, read, span } from "./lib.mjs";

const { text, n } = read(span(), WRITER);
const r = find(items(text), [
  ["`onus brief <sprint>` (the page of the request)", /\bonus brief (?!--sprint)<?[a-z]/i],
  ["the PR body", BODY],
  ["comes first", FIRST],
  ["a PR", /\b(PR|pull request)\b/i],
]);
if (r.missing.length) fail(`no unit of ${WRITER} says the PR body starts with the output of onus brief <sprint>; the closest lacks: ${r.missing.join("; ")}`);
ok(`The writer's brief (${n} lines) tells the writer to start the PR body with the page of the request from onus brief <sprint>: "${quote(r.unit)}"`);
