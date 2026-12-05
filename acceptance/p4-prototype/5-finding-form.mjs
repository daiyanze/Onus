// Criterion 4, the form: the file gives the form of a finding, so that the
// author's check and the writer's finding agree: a line that starts with
// `criterion:`; then for each version a line that starts with `- version:`
// with a line that starts with `result:` directly below it; then a line
// that starts with `kept:`. The check reads the file as a parser of a
// finding would: by line, with the indent ignored. An empty line between
// the groups is allowed; any other line between them is not.
import { FILE, approach, check, fail } from "./lib.mjs";

check(() => {
  const rows = approach().text.split("\n").map((r) => r.trim());
  const next = (i) => { while (i < rows.length && !rows[i]) i++; return i; };
  let found = null;
  for (let i = 0; i < rows.length && !found; i++) {
    if (!/^criterion:/.test(rows[i])) continue;
    let k = next(i + 1);
    let versions = 0;
    while (/^- version:/.test(rows[k] ?? "") && /^result:/.test(rows[k + 1] ?? "")) { versions++; k = next(k + 2); }
    if (versions && /^kept:/.test(rows[k] ?? "")) found = { from: i + 1, to: k + 1, versions };
  }
  if (!found) {
    const has = ["criterion:", "- version:", "result:", "kept:"].filter((p) => rows.some((r) => r.startsWith(p)));
    fail(`${FILE} has no form of a finding: a line \`criterion:\`, then \`- version:\` with \`result:\` on the line below it, then a line \`kept:\` (lines that start so: ${has.join(", ") || "none"})`);
  }
  return `${FILE} gives the form of a finding at lines ${found.from} to ${found.to}: \`criterion:\`, ${found.versions} time(s) \`- version:\` with \`result:\` on the line below it, then \`kept:\``;
});
