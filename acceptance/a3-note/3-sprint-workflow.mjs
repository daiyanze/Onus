// Criterion 3: skills/onus/workflows/sprint.md is 40 lines at most and has the
// four parts When, Proof, Steps, Note, once each, in that order, none empty
// (a heading `## When` or a label `**When**:`, as in workflows/feature.md).
// A text check. It also reads, loosely, what the request says the file tells:
// the note, the PR, the evidence as a PR comment, and that the agent does not
// merge. It cannot see an agent follow the file (COVERAGE.md).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

const FILE = "skills/onus/workflows/sprint.md";
check(() => {
  if (!existsSync(join(ROOT, FILE))) fail(`${FILE} is not there`);
  const text = readFileSync(join(ROOT, FILE), "utf8");
  const lines = text.trimEnd().split("\n");
  if (lines.length > 40) fail(`${FILE} has ${lines.length} lines; 40 at most`);
  const label = (line) => {
    const m = /^#{1,6}\s+\W*(when|proof|steps|notes?)\b/i.exec(line) ?? /^\*{0,2}(when|proof|steps|notes?)\*{0,2}:/i.exec(line);
    return m ? m[1].toLowerCase().replace(/^notes$/, "note") : null;
  };
  const found = lines.map((line, i) => ({ part: label(line), i, line })).filter((x) => x.part);
  const order = found.map((x) => x.part).join();
  if (order !== "when,proof,steps,note") fail(`${FILE} needs the parts When, Proof, Steps, Note, once each and in that order; found: ${order || "none"}`);
  found.forEach((x, n) => {
    const rest = x.line.startsWith("#") ? "" : x.line.replace(/^[*\s]*\w+[*:\s]*/, "");
    const body = lines.slice(x.i + 1, found[n + 1]?.i ?? lines.length).join("").trim();
    if (!(rest + body).trim()) fail(`${FILE}: the part ${x.part} is empty`);
  });
  const flat = text.replace(/\s+/g, " ");
  const tells = {
    "the note (`onus note` or `notes/<name>.md`)": /onus(\.mjs)? note\b|\bnotes\//,
    "the PR": /\bPRs?\b|pull request/i,
    "the evidence as a comment": /evidence[^.]{0,120}comment|comment[^.]{0,120}evidence/i,
    "that the agent does not merge (\"merge\" with \"not\", \"never\" or \"owner\" in the same sentence)": /\b(not|never|n't|no|owner|person|human)\b[^.]{0,100}\bmerg|\bmerg\w*[^.]{0,100}\b(not|never|owner|person|human)\b/i,
  };
  const missing = Object.entries(tells).filter(([, re]) => !re.test(flat)).map(([k]) => k);
  if (missing.length) fail(`${FILE} does not tell: ${missing.join("; ")}`);
  return `${FILE} has ${lines.length} lines (40 at most) and the parts When, Proof, Steps, Note in order; it names the note, the PR, the evidence as a comment, and who does not merge`;
});
