// level: structure
// Criterion: the count of choices in the writer's report is the count of lines in evidence/<sprint>/decided.md.
// Read in writer.md at the end of the sprint (span() in lib.mjs). writer.md stays at 40 lines at most.
import { WRITER, fail, find, items, ok, quote, read, span } from "./lib.mjs";

const { text, n } = read(span(), WRITER);
const r = find(items(text), [
  ["the report", /\breport/i],
  ["the count of choices", /\b(count|number) of (the )?choices\b|\bhow many choices\b|\bchoices?\b[^.]*\b(count|number)\b/i],
  ["is the count of lines", /\b(count|number) of (the |its )?lines\b|\blines? (in|of) (that file|the file|decided\.md)\b|\bdecided\.md\b[^.]*\blines\b|\bone (choice )?(a|per|for each) line\b/i],
  ["in decided.md", /decided\.md|that file|the file/i],
]);
if (r.missing.length) fail(`no unit of ${WRITER} says the count of choices in the report is the count of lines in decided.md; the closest lacks: ${r.missing.join("; ")}`);
ok(`The writer's brief (${n} lines) says the count of choices in its report is the count of lines in decided.md: "${quote(r.unit)}"`);
