// Criterion 1: on fixture transcripts (a main session, an author subagent,
// an examiner subagent) and a fixture sprint, `onus tokens` prints the table
// with the five rows, and each token figure is the sum the fixture gives.
// The lock and the run log of the fixture are made by `onus lock` and
// `onus verify`; the log holds a second sprint and a run that passed, and
// neither is counted. A step that must stay true: the author, who bought
// four locked checks, is not marked `waste?`.
import { check, sprint, wantTable } from "./lib.mjs";

check(() => {
  const s = sprint();
  wantTable(s.onus(["tokens", "s1", ...s.files]), "onus tokens s1 with the three transcripts");
  // The order of the transcript files changes nothing.
  wantTable(s.onus(["tokens", "s1", ...[...s.files].reverse()]), "onus tokens s1 with the subagents' transcripts first");
  return "onus tokens prints a table with the rows Writer, Author, Cross-examination, Gate and Rework for the fixture sprint: weighted tokens 3800 (or 2000 less the rework), 1300, 1700, 0 and 1800; 4 locked checks; 3 failed and 2 tamper runs of verify";
});
