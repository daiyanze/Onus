// Criterion 3, the workflow file: skills/onus/workflows/bugfix.md is 40 lines
// at most and has the four parts When, Proof, Steps, Note in that order, none
// empty (the form of workflows/feature.md). A part starts at a heading
// ("## When ...") or a label ("When:", "**When:**"). It names the flag
// `--symptom`, and its Steps speak of the project's tests.
import { check, fail, fileLines } from "./lib.mjs";

const rel = "skills/onus/workflows/bugfix.md";
const PARTS = ["when", "proof", "steps", "note"];
const label = (line) => {
  const m = /^#{1,6}\s+\W*(when|proof|steps|notes?)\b/i.exec(line) ?? /^\*{0,2}(when|proof|steps|notes?)\*{0,2}:/i.exec(line);
  return m ? m[1].toLowerCase().replace(/^notes$/, "note") : null;
};

check(() => {
  const lines = fileLines(rel);
  if (!lines) fail(`${rel} is missing`);
  if (lines.length > 40) fail(`${rel} has ${lines.length} lines; 40 at most`);
  const found = lines.map((line, i) => ({ part: label(line), i, line })).filter((x) => x.part);
  const order = found.map((x) => x.part);
  if (order.join() !== PARTS.join()) fail(`${rel} must have the parts When, Proof, Steps, Note, once each and in that order; found: ${order.join(", ") || "none"}`);
  const body = {};
  found.forEach((x, n) => {
    const rest = x.line.startsWith("#") ? "" : x.line.replace(/^[#*\s]*\w+[*:\s]*/, "");
    body[x.part] = `${rest}\n${lines.slice(x.i + 1, found[n + 1]?.i ?? lines.length).join("\n")}`.trim();
    if (!body[x.part]) fail(`${rel}: the part ${x.part} is empty`);
  });
  if (!lines.join("\n").includes("--symptom")) fail(`${rel} does not name the flag --symptom of onus lock`);
  if (!/\btests?\b/i.test(body.steps)) fail(`${rel}: no step speaks of the project's tests (the check's case goes there, so that the bug cannot come back)`);
  return `${rel} has ${lines.length} lines (40 at most) and the four parts When, Proof, Steps, Note, in order and not empty; it names --symptom, and a step speaks of the project's tests`;
});
