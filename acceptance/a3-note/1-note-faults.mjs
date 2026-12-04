// Criterion 1: on fixtures, `onus note <file>` passes a good note (exit 0) and
// fails each of the five faults (exit not 0), with a line that names the fault
// on stdout or stderr. Each bad note is the good note with one fault. The form
// of the notes is at the top of lib.mjs.
// Good: 20 lines with `**Adds.**` and no part "Protected files"; and 40 lines
// exactly, with `**Adds:**` and the part "Protected files".
import { check, fail, note, repo, shown } from "./lib.mjs";

const named = (...words) => (line) => words.some((w) => line.toLowerCase().includes(w));
const ORDER = /order|before|after|expect|place|position|follow|sequence|first|preced/i;
const FAULTS = [
  ["too long (41 lines)", note({ lines: 41 }), "the length (\"40\", \"41\", \"long\" or \"lines\")", (l) => /\b4[01]\b|long|\blines?\b/i.test(l)],
  ["lacks the part Try it", note({ drop: "Try it" }), "the part \"Try it\"", named("try it")],
  ["lacks the part Not done", note({ drop: "Not done" }), "the part \"Not done\"", named("not done")],
  ["Try it before Choices", note({ swap: ["Choices", "Try it"] }), "the order (a word such as \"order\", \"before\", \"after\", \"expected\", or both labels \"Choices\" and \"Try it\")",
    (l) => ORDER.test(l) || (named("choices")(l) && named("try it")(l))],
  ["4 ideas", note({ ideas: 4 }), "the ideas (\"idea\")", named("idea")],
  ["an evidence file that is not there", note({ evidence: "evidence/gone.md" }), "the file \"evidence/gone.md\"", named("evidence/gone.md")],
];

check(() => {
  const r = repo({ "evidence/s1.md": "# Evidence: s1\n\n**pass** · 1 of 1 checks pass\n" });
  const run = (text) => { r.put("notes/s1.md", text); return r.onus("note", "notes/s1.md"); };
  const goods = [["20 lines, no part Protected files", note()], ["40 lines exactly, labels with a colon, with the part Protected files", note({ punct: ":", protectedFiles: true, lines: 40 })]];
  for (const [what, text] of goods) {
    const res = run(text);
    if (res.code !== 0) fail(`a good note (${what}) must pass: wanted exit 0 from \`onus note notes/s1.md\`, got ${shown(res)}`);
  }
  const lines = new Set();
  for (const [what, text, name, test] of FAULTS) {
    const res = run(text);
    if (res.code === 0) fail(`a note with one fault (${what}) must fail: \`onus note\` gave exit 0`);
    const line = res.all.find(test);
    if (!line) fail(`a note with one fault (${what}): exit ${res.code}, but no line names ${name}; got "${res.all.join(" | ")}"`);
    lines.add(line);
  }
  if (lines.size < 4) fail(`the faults are not told apart: the same line names several of them: "${[...lines].join(" | ")}"`);
  return `onus note passes 2 good notes (20 lines; 40 lines with Protected files) and fails ${FAULTS.length} bad ones, each with a line that names its fault: 41 lines, a part that is not there (2 notes), parts in another order, 4 ideas, an evidence file that is not in the repository`;
});
