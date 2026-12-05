// Criterion 1: step 2 of skills/onus/SKILL.md says what to do when no
// workflow fits the request: the writer copies `workflows/TEMPLATE.md` to
// `.onus/workflows/<name>.md` in the project and fills its five parts,
// until `onus workflow` accepts the file. The words are compared with no
// markdown marks; other words are allowed. The path that the step gives is
// also walked: a copy of the shipped TEMPLATE.md at that place in a new
// project is a file that `onus workflow` reads as a workflow.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SKILL, broke, check, fail, fixture, lacks, project, short, step } from "./lib.mjs";

const TERMS = [
  ["no workflow fits", /\b(no|none|not|neither|nothing)\b[^.]*\bfits?\b|\bfits?\b[^.]*\b(no|none|not)\b/i],
  ["copy", /\bcop(y|ies|ied)\b/i],
  ["workflows/TEMPLATE.md", /\bTEMPLATE\.md\b/],
  [".onus/workflows/<name>.md", /\.onus\/workflows\/[^\s/]+\.md/],
  ["its five parts", /\b(five|5) parts\b/i],
  ["`onus workflow` on the file", /\bonus workflow\b/],
  ["until it accepts the file", /\baccepts?\b|\baccepted\b|\bexit 0\b|\bpass(es)?\b|\bok\b|\bno faults?\b|\brefus/i],
];

check(() => {
  const template = "skills/onus/workflows/TEMPLATE.md";
  if (!existsSync(join(ROOT, template))) fixture(`${template} is missing`);
  const text = step(2);
  const missing = lacks(text, TERMS);
  if (missing.length) fail(`step 2 of ${SKILL} does not say what to do when no workflow fits; it lacks: ${missing.join("; ")}`);
  const p = project();
  p.put(".onus/workflows/sort.md", readFileSync(join(ROOT, template), "utf8"));
  const r = p.run("workflow", ".onus/workflows/sort.md");
  if (broke(r) || !/^workflow: /m.test(r.text)) fail(`a copy of ${template} at .onus/workflows/sort.md of a new project is not read as a workflow by \`onus workflow\`: ${short(r)}`);
  return `step 2 of ${SKILL} says: no workflow fits, copy TEMPLATE.md to .onus/workflows/<name>.md, fill its five parts, \`onus workflow\` accepts the file; and \`onus workflow\` reads such a copy as a workflow (${short(r)})`;
});
