// Criterion (point 1): the writer reports 3 lines at most to the lead: the
// last line of `onus verify`, the PR link, the count of choices. One unit of
// skills/onus/writer.md (a step, a list item or a paragraph) must hold the
// limit and the three lines.
import { WRITER, fail, find, items, ok, readNew } from "./lib.mjs";

const units = items(readNew(WRITER));
const r = find(units, [
  ["a report", /\breport|\breply|\btell|\breturn/i],
  ["3 lines at most", /\b(3|three)\b[^.]*\blines?\b|\blines?\b[^.]*\b(3|three)\b/i],
  ["the last line of onus verify", /\b(last|result|final) line\b/i],
  ["onus verify", /\bonus verify\b/],
  ["the PR link", /\b(link|url)\b/i],
  ["the count of choices", /\b(count|number|how many)\b[^.]*\bchoices?\b/i],
]);
if (r.missing.length) fail(`no unit of ${WRITER} gives the writer's report of 3 lines at most; the closest lacks: ${r.missing.join("; ")}`);
ok(`${WRITER} says the writer reports 3 lines at most: the last line of onus verify, the PR link, the count of choices ("${r.unit.slice(0, 80)}...")`);
