// Criterion 1: on fixtures, `onus workflow <file>` passes a good file
// (exit 0) and fails each of the five faults (exit not 0), with output that
// names the fault. The fixtures are a project's own workflows, in
// `.onus/workflows/` of a temporary repository. Each bad file has one fault.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SHIPPED, check, fail, fixture, project, short, today } from "./lib.mjs";

const PARTS = {
  When: ["The request reports behaviour that is wrong now."],
  Proof: ["- Each check must fail at the plan commit, when the bug is still there.", "- Each check passes at the head of the PR."],
  Steps: ["1. The author writes a check that shows the bug.", "2. Lock the checks, then make the plan commit.", "3. Mend the bug, and verify until it passes."],
  Note: ["The PR body says what was wrong, in one line."],
};
/** A workflow file: the parts named in `order`, with `over` in place of the usual text, and `lines` lines in all when given. */
function file({ order = ["When", "Proof", "Steps", "Note"], over = {}, lines = 0 } = {}) {
  const out = ["# Workflow: bugfix", ""];
  for (const name of order) out.push(`## ${name}`, "", ...(over[name] ?? PARTS[name]), "");
  out.pop();
  for (let n = 1; out.length < lines; n++) out.push(`- More of the last part, line ${n}.`);
  return `${out.join("\n")}\n`;
}
const without = (name) => file({ order: Object.keys(PARTS).filter((p) => p !== name) });

const GOOD = [
  ["good.md", "a good file of 20 lines", file()],
  ["full.md", "a good file of 40 lines, which is not over 40", file({ lines: 40 })],
];
// name, what it is, the text, and what a line that names the fault says.
const BAD = [
  ["b1.md", "a file of 41 lines", file({ lines: 41 }), /\b40\b|\blines?\b|long/i, "40, or the lines"],
  ["b2.md", "a file with no When", without("When"), /\bwhen\b/i, "When"],
  ["b3.md", "a file with no Proof", without("Proof"), /\bproof\b/i, "Proof"],
  ["b4.md", "a file with no Steps", without("Steps"), /\bsteps?\b/i, "Steps"],
  ["b5.md", "a file with no Note", without("Note"), /\bnote\b/i, "Note"],
  ["b6.md", "a file with Steps before Proof", file({ order: ["When", "Steps", "Proof", "Note"] }), /order|before|after|follow|preced|sequence|place|position/i, "the order"],
  ["b7.md", "a file whose Proof does not say when a check must fail (its Steps do)",
    file({ over: { Proof: ["- Each check passes at the head of the PR.", "- The project's tests pass at the head."], Steps: ["1. The author writes a check that fails while the bug is there.", "2. Mend the bug, and verify until it passes."] } }), /\bproof\b/i, "Proof"],
  ["b8.md", "a file with no numbered step", file({ over: { Steps: ["- The author writes a check that shows the bug.", "- Mend the bug, and verify until it passes."] } }), /step|number/i, "the step, or the number"],
];

check(() => {
  today();
  const shipped = join(ROOT, SHIPPED, "feature.md");
  if (!existsSync(shipped)) fixture(`${SHIPPED}/feature.md is missing`);
  const p = project();
  const dir = ".onus/workflows";
  const good = [...GOOD, ["feature.md", `a copy of ${SHIPPED}/feature.md`, readFileSync(shipped, "utf8")]];
  for (const [name, , text] of [...good, ...BAD]) p.put(`${dir}/${name}`, text);

  for (const [name, what] of good) {
    const r = p.workflow(`${dir}/${name}`);
    if (r.code !== 0) fail(`${what}: wanted exit 0 from \`onus workflow ${dir}/${name}\`, got ${short(r)}`);
  }
  const said = [];
  for (const [name, what, , names, word] of BAD) {
    const r = p.workflow(`${dir}/${name}`);
    if (r.code === 0) fail(`${what}: wanted an exit that is not 0, got ${short(r)}`);
    const text = r.text.split(p.root).join("").split(`${dir}/${name}`).join("").split(name).join("").trim();
    if (!names.test(text)) fail(`${what}: no line of the output names the fault (${word}): got ${short(r)}`);
    said.push([what, text]);
  }
  // One line for every bad file names no fault: the output of two faults is not the same.
  for (const [i, [what, text]] of said.entries()) {
    const twin = said.slice(0, i).find(([, t]) => t === text);
    if (twin) fail(`${twin[0]} and ${what} give the same output, so it does not name the fault: "${text}"`);
  }
  return `onus workflow passes ${good.length} good files (exit 0) and fails ${BAD.length} bad files, one fault each (over 40 lines; no When, Proof, Steps or Note; another order; a Proof with no word on when a check fails; no numbered step), each with output that names its fault`;
});
