// Criterion 3: `onus workflow <file>` checks an approach file. In a
// temporary project, on files in `.onus/approaches/`: a good approach of
// five parts (When, Steps, Proof, Do not, Source; no Note) passes, at 15
// lines and at 60 lines (exit 0). It fails (exit not 0), with output that
// names the fault, a file of 61 lines, a file that lacks each one of the
// five parts, and a file whose Proof names no check that can fail (one
// with words but no failing check, one with an empty Proof). The shipped
// workflow feature.md still passes, so the workflow rules still stand.
import { ROOT, check, fail, project, short, today } from "./lib.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const TEXT = {
  When: ["A request asks to rename a thing across the code."],
  Steps: ["1. List each use of the old name.", "2. Rename one use at a time, and run the tests after each."],
  Proof: ["- A check that fails while the old name is still in the code.", "- The project's tests pass."],
  "Do not": ["- Do not rename in generated files: the generator writes them again."],
  Source: ["Real use: the rename of the store module, sprint 12."],
};
const ORDER = Object.keys(TEXT);
function file({ order = ORDER, over = {}, lines = 0 } = {}) {
  const out = ["# Approach: rename", ""];
  for (const name of order) out.push(`## ${name}`, "", ...(over[name] ?? TEXT[name]), "");
  out.pop();
  for (let n = 1; out.length < lines; n++) out.push(`Real use, more of the source, line ${n}.`);
  return `${out.join("\n")}\n`;
}
const without = (name) => file({ order: ORDER.filter((p) => p !== name) });

const GOOD = [
  ["good.md", "a good approach of 15 lines", file()],
  ["full.md", "a good approach of 60 lines, which is not over 60", file({ lines: 60 })],
];
// name, what it is, the text, a pattern that a line naming the fault matches, and the fault in words.
const BAD = [
  ["b1.md", "an approach of 61 lines", file({ lines: 61 }), /\b60\b|\b61\b|long/i, "60, or the length"],
  ["b2.md", "an approach with no When", without("When"), /\bwhen\b/i, "When"],
  ["b3.md", "an approach with no Steps", without("Steps"), /\bsteps?\b/i, "Steps"],
  ["b4.md", "an approach with no Proof", without("Proof"), /\bproof\b/i, "Proof"],
  ["b5.md", "an approach with no Do not", without("Do not"), /\bdo not\b/i, "Do not"],
  ["b6.md", "an approach with no Source", without("Source"), /\bsource\b/i, "Source"],
  ["b7.md", "an approach whose Proof names no check that can fail (its Steps say fail)",
    file({ over: { Proof: ["- The names read well to the owner.", "- The sprint note lists each rename."], Steps: ["1. List each use; a use that is left would fail the build.", "2. Rename one use at a time."] } }), /\bproof\b/i, "Proof"],
  ["b8.md", "an approach with an empty Proof", file({ over: { Proof: [] } }), /\bproof\b/i, "Proof"],
];

check(() => {
  today();
  const p = project();
  const dir = ".onus/approaches";
  for (const [name, , text] of [...GOOD, ...BAD]) p.put(`${dir}/${name}`, text);
  for (const [name, what] of GOOD) {
    const r = p.workflow(`${dir}/${name}`);
    if (r.code !== 0) fail(`${what}: wanted exit 0 from \`onus workflow ${dir}/${name}\`, got ${short(r)}`);
  }
  const said = [];
  for (const [name, what, , names, word] of BAD) {
    const r = p.workflow(`${dir}/${name}`);
    if (r.code === 0) fail(`${what}: wanted an exit that is not 0 from \`onus workflow ${dir}/${name}\`, got ${short(r)}`);
    const text = r.text.split(p.root).join("").split(`${dir}/${name}`).join("").split(name).join("").trim();
    if (!names.test(text)) fail(`${what}: no line of the output names the fault (${word}): got ${short(r)}`);
    said.push([what, text]);
  }
  for (const [i, [what, text]] of said.entries()) {
    const twin = said.slice(0, i).find(([w, t]) => t === text && !(w.includes("Proof") && what.includes("Proof")));
    if (twin) fail(`${twin[0]} and ${what} give the same output, so it does not name the fault: "${text}"`);
  }
  // A workflow file is still judged as a workflow: one with no Note fails, the shipped one passes.
  const wf = readFileSync(join(ROOT, "skills/onus/workflows/feature.md"), "utf8");
  p.put(".onus/workflows/feature.md", wf);
  p.put(".onus/workflows/nonote.md", wf.replace(/^## Note[\s\S]*$/m, ""));
  const a = p.workflow(".onus/workflows/feature.md");
  if (a.code !== 0) fail(`a copy of the shipped feature.md in .onus/workflows: wanted exit 0, got ${short(a)}`);
  const b = p.workflow(".onus/workflows/nonote.md");
  if (b.code === 0) fail(`a workflow with no Note in .onus/workflows: wanted an exit that is not 0, got ${short(b)}`);
  return `onus workflow passes ${GOOD.length} good approach files (exit 0, 15 and 60 lines) and fails ${BAD.length} bad ones (61 lines; no When, Steps, Proof, Do not or Source; a Proof with no check that can fail; an empty Proof), each with output that names its fault; workflow files are still checked as workflows`;
});
