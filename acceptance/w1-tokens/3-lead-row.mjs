// Criterion: `onus tokens` prints a `Lead` row when it has tokens; with no
// writer subagent it prints no `Lead` row and the same numbers as before.
// Surface: `node scripts/onus.mjs tokens s1 <transcripts>` in an empty git repository.
import { check, fail, number, rows, SUMS, table, transcripts } from "./lib.mjs";

// The table that `onus tokens` gave for the "none" fixture when this check was written: first cell, then its numbers.
const BEFORE = { "Part": [], "Writer": [1500, 75], "Author": [500, 25, 0], "Cross-examination": [0, 0, 0, 0], "Gate": [0, 0, 0, 0], "Rework (in the writer's tokens)": [0, 0] };
const nums = (cells) => cells.join(" ").replace(/(?<=\d),(?=\d{3})/g, "").match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];

check(() => {
  const t = table(transcripts("writer"));
  const r = rows(t);
  const lead = Object.keys(r).filter((k) => /^lead\b/i.test(k));
  if (lead.length !== 1 || r[lead[0]].length !== 1) fail(`with a writer subagent, wanted one table row whose first cell is Lead; got the rows ${Object.keys(r).join(", ")}`);
  if (number(r[lead[0]][0][0]) !== SUMS.main) fail(`the Lead row has ${r[lead[0]][0][0]} tokens, not ${SUMS.main} (the main session)`);
  if (number(r.Writer?.[0]?.[0]) !== SUMS.writer) fail(`with a writer subagent, the Writer row has ${r.Writer?.[0]?.[0]} tokens, not ${SUMS.writer} (the writer subagent)`);
  const n = rows(table(transcripts("none")));
  if (Object.keys(n).some((k) => /^lead\b/i.test(k))) fail("with no writer subagent, the table has a Lead row");
  const got = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, nums(v[0])]));
  if (JSON.stringify(got) !== JSON.stringify(BEFORE)) fail(`with no writer subagent, the table changed: ${JSON.stringify(got)}, before ${JSON.stringify(BEFORE)}`);
  return `onus tokens: with a writer subagent it prints a Lead row (${SUMS.main}, the main session) and a Writer row (${SUMS.writer}); with none it prints no Lead row and the same rows and numbers as before`;
});
