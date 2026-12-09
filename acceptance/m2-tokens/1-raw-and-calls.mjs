// level: surface
// On fixture transcripts (a lead, an author, a writer, one subagent whose role is not known), each row of
// `onus tokens` gets the raw tokens and the count of model calls beside the weighted tokens: the rows Lead,
// Author and Writer each hold their three numbers, each in its own cell.
import { WANT, fail, holds, row, run, show } from "./lib.mjs";

const { table } = run();
for (const name of ["Lead", "Author", "Writer"]) {
  const r = row(table, name);
  if (!r) fail(`the table has no row ${name}`);
  const [w, raw, calls] = WANT[name];
  if (!holds(r, WANT[name])) fail(`row ${name}: wanted the weighted tokens ${w}, the raw tokens ${raw} and the model calls ${calls}, each in a cell; got ${show(r)}`);
}
console.log(`onus tokens: Lead ${WANT.Lead.join("/")}, Author ${WANT.Author.join("/")}, Writer ${WANT.Writer.join("/")} (weighted/raw/calls), as the fixture transcripts give`);
