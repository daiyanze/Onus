// Criterion 3, the workflow file: skills/onus/workflows/examine.md exists, is
// 40 lines at most, has the four parts When, Proof, Steps, Note in that
// order, none empty (the form of workflows/feature.md), and names `--add`.
// A part starts at a heading ("## When ...") or a label ("When:", "**When:**").
import { check, fail, read } from "./lib.mjs";

check(() => {
  const rel = "skills/onus/workflows/examine.md";
  const { text, lines } = read(rel);
  if (lines.length > 40) fail(`${rel} has ${lines.length} lines; 40 at most`);
  const label = (line) => {
    const m = /^#{1,6}\s+\W*(when|proof|steps|notes?)\b/i.exec(line) ?? /^\*{0,2}(when|proof|steps|notes?)\*{0,2}:/i.exec(line);
    return m ? m[1].toLowerCase().replace(/^notes$/, "note") : null;
  };
  const found = lines.map((line, i) => ({ part: label(line), i, line })).filter((x) => x.part);
  const order = found.map((x) => x.part).join(", ");
  if (order !== "when, proof, steps, note") fail(`${rel} must have the parts When, Proof, Steps, Note, once each and in that order; found: ${order || "none"}`);
  found.forEach((x, n) => {
    const rest = x.line.replace(/^[#*\s]*\w+[*:\s]*/, "");
    const body = lines.slice(x.i + 1, found[n + 1]?.i ?? lines.length).join("").trim();
    if (!x.line.startsWith("#") ? !(rest + body).trim() : !body) fail(`${rel}: the part ${x.part} is empty`);
  });
  if (!/--add\b/.test(text)) fail(`${rel} does not name the command that adds a finding as a check (\`onus lock <sprint> --add\`)`);
  return `${rel} has ${lines.length} lines (40 at most), the four parts When, Proof, Steps, Note, in order and not empty, and names --add`;
});
