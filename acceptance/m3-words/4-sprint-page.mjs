// level: structure
// Criterion: the lead puts the page of the sprint first in the sprint PR. workflows/sprint.md (read at the end of the
// sprint, span() in lib.mjs) says the sprint PR body starts with the output of `onus brief --sprint`, then the sprint
// note. sprint.md stays at 40 lines at most.
import { BODY, FIRST, SPRINT_WF, WF_MAX, fail, find, items, ok, quote, read, span } from "./lib.mjs";

const { text, n } = read(span(), SPRINT_WF, WF_MAX);
const r = find(items(text), [
  ["`onus brief --sprint` (the page of the sprint)", /\bonus brief --sprint\b/i],
  ["the PR body", BODY],
  ["comes first", FIRST],
  ["then the sprint note", /\bnote\b/i],
]);
if (r.missing.length) fail(`no unit of ${SPRINT_WF} says the sprint PR body starts with the output of onus brief --sprint, then the note; the closest lacks: ${r.missing.join("; ")}`);
ok(`The sprint workflow (${n} lines) tells the lead to start the sprint PR body with the page of the sprint from onus brief --sprint, then the note: "${quote(r.unit)}"`);
