// skills/onus/workflows/feature.md exists, is 40 lines at most, and has the four
// parts When, Proof, Steps, Note in that order, none empty.
// A part starts at a heading ("## When ...") or a label ("When:", "**When:**").
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const rel = "skills/onus/workflows/feature.md";
const path = join(process.env.ONUS_ROOT ?? process.cwd(), rel);
const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };
if (!existsSync(path)) fail(`${rel} is missing`);
const lines = readFileSync(path, "utf8").trimEnd().split("\n");
if (lines.length > 40) fail(`${rel} has ${lines.length} lines; 40 at most`);
const PARTS = ["when", "proof", "steps", "note"];
const label = (line) => {
  const m = /^#{1,6}\s+\W*(when|proof|steps|notes?)\b/i.exec(line) ?? /^\*{0,2}(when|proof|steps|notes?)\*{0,2}:/i.exec(line);
  return m ? m[1].toLowerCase().replace(/^notes$/, "note") : null;
};
const found = lines.map((line, i) => ({ part: label(line), i, line })).filter((x) => x.part);
const order = found.map((x) => x.part);
if (order.join() !== PARTS.join()) fail(`${rel} must have the parts When, Proof, Steps, Note, once each and in that order; found: ${order.join(", ") || "none"}`);
found.forEach((x, n) => {
  const rest = x.line.replace(/^[#*\s]*\w+[*:\s]*/, "");
  const body = lines.slice(x.i + 1, found[n + 1]?.i ?? lines.length).join("").trim();
  if (!x.line.startsWith("#") ? !(rest + body).trim() : !body) fail(`${rel}: the part ${x.part} is empty`);
});
console.log(`ok: ${rel} has ${lines.length} lines (40 at most) and the four parts When, Proof, Steps, Note, in order and not empty`);
