// level: surface
// Criteria (1) and (2): a trial (arm none, fake runtime) of a task whose
// map.json lists R1, R2, R3, H1, H2 while its ticket names only R1 to R3.
// The result file has a row for H1 and one for H2, each marked as hidden,
// with the grader's result (H1 fail, H2 pass); R1 to R3, which the ticket
// names, are rows that are not marked hidden.
import { brief, check, isHidden, no, rowOf, suite, trials, why } from "./lib.mjs";

await check(() => {
  const s = suite();
  const t = trials(s, "none", "D1");
  const j = t.of("none", "D1");
  if (!j) no(`no result file for the task D1 (exit ${t.r.status}): ${why(t.r)}`);
  if (j.score?.graderError) no(`the trial of D1 records a grader error: ${j.score.graderError}`);
  const sc = j.score;
  for (const [id, want] of [["H1", "fail"], ["H2", "pass"]]) {
    const row = rowOf(sc, id);
    if (!row) no(`the result of D1 has no row for the hidden requirement ${id} (rows: ${brief(sc)})`);
    if (!isHidden(row)) no(`the row of ${id} is not marked as hidden: ${JSON.stringify(row)}`);
    if (row.actual !== want) no(`the row of ${id} gives actual ${row.actual}, not the grader's ${want}`);
  }
  const marked = ["R1", "R2", "R3"].filter((id) => !rowOf(sc, id) || isHidden(rowOf(sc, id)));
  if (marked.length) no(`the ticket's requirements ${marked.join(", ")} are missing or marked hidden (rows: ${brief(sc)})`);
  const extra = sc.requirements.filter((r) => !["R1", "R2", "R3", "H1", "H2"].includes(r.id));
  if (extra.length || sc.requirements.length !== 5) no(`the result of D1 has ${sc.requirements.length} rows, not one for each of R1, R2, R3, H1, H2 (rows: ${brief(sc)})`);
  return `a task whose map.json adds H1 and H2 to its ticket's R1 to R3 gets a result row for each, H1 (fail) and H2 (pass) marked as hidden with the grader's result, R1 to R3 not marked (${brief(sc)})`;
});
