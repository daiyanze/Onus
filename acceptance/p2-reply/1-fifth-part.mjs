// Criterion 1: a workflow has five parts, with `Reply` after `Note`, and it
// is still 40 lines at most. On a project's own workflows, in a temporary
// repository, `onus workflow <file>` passes a file with the five parts in
// order (a short one, one of 40 lines, one with a Reply of 6 lines) and
// fails, with output that names the fault: Reply before Note; Reply with no
// Note (`Note` stays); 41 lines.
import { ORDER, RESULT, check, fail, file, project, said, short, today } from "./lib.mjs";

const six = [RESULT, "- The link to the PR.", "- What no check proves.", "- Each choice, with its reason.", "- What is not done.", "- The next step for the owner."];
const GOOD = [
  ["good.md", "a file with When, Proof, Steps, Note, Reply", file()],
  ["full.md", "a file with the five parts and 40 lines", file({ lines: 40 })],
  ["six.md", "a file whose Reply has 6 lines", file({ over: { Reply: six } })],
];
const BAD = [
  ["b1.md", "a file with Reply before Note", file({ order: ["When", "Proof", "Steps", "Reply", "Note"] }), /order|before|after|follow|preced|sequence|place|position|last/i, "the order"],
  ["b2.md", "a file with Reply and no Note", file({ order: ORDER.filter((n) => n !== "Note") }), /\bnote\b/i, "Note"],
  ["b3.md", "a file with the five parts and 41 lines", file({ lines: 41 }), /\b40\b|\b41\b|long/i, "40, or the length"],
];

check(() => {
  today();
  const p = project();
  const dir = ".onus/workflows";
  for (const [name, , text] of [...GOOD, ...BAD]) p.put(`${dir}/${name}`, text);
  for (const [name, what] of GOOD) {
    const r = p.workflow(`${dir}/${name}`);
    if (r.code !== 0) fail(`${what}: wanted exit 0 from \`onus workflow ${dir}/${name}\`, got ${short(r)}`);
  }
  for (const [name, what, , names, word] of BAD) {
    const r = p.workflow(`${dir}/${name}`);
    if (r.code === 0) fail(`${what}: wanted an exit that is not 0 from \`onus workflow\`, got ${short(r)}`);
    if (!names.test(said(r, p, `${dir}/${name}`))) fail(`${what}: no line of the output names the fault (${word}): got ${short(r)}`);
  }
  return `onus workflow passes ${GOOD.length} files with the five parts When, Proof, Steps, Note, Reply (one of 40 lines, one with a Reply of 6 lines) and fails Reply before Note, Reply with no Note, and 41 lines, each with output that names its fault`;
});
