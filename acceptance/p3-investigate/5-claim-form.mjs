// Criterion 5: the file gives the form of a claim as three lines, one below
// the other, so that the author's check and the writer's finding agree:
// a line that starts with `- claim:`, the next that starts with `command:`,
// the next that starts with `prints:`. The check reads the file as a parser
// of a finding would: by line, with the indent ignored.
import { FILE, approach, check, fail } from "./lib.mjs";

check(() => {
  const rows = approach().text.split("\n").map((r) => r.trim());
  const at = rows.findIndex((r, i) => /^- claim:/.test(r) && /^command:/.test(rows[i + 1] ?? "") && /^prints:/.test(rows[i + 2] ?? ""));
  if (at < 0) {
    const has = ["- claim:", "command:", "prints:"].filter((k) => rows.some((r) => r.startsWith(k)));
    fail(`${FILE} has no three lines in a row that start with \`- claim:\`, \`command:\` and \`prints:\` (lines that start so: ${has.join(", ") || "none"})`);
  }
  return `${FILE} gives the form of a claim at lines ${at + 1} to ${at + 3}: "${rows[at]}" / "${rows[at + 1]}" / "${rows[at + 2]}"`;
});
