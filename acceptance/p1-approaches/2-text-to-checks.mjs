// Criterion 2: skills/onus/approaches/text-to-checks.md is the approach as
// docs/plans/assurance-layer.md ("First approach: `text-to-checks`") writes
// it: each sentence of the plan's When, Steps (four numbered steps, in
// order), Proof, Do not (four items) and Source is in the matching part of
// the file, and `onus workflow` run on the file at the root passes it
// (exit 0). The plan text is copied here, so an edit of the plan does not
// move the check. Markdown marks, list markers, case and line breaks are
// not compared; added words are allowed.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { APPROACHES, PARTS, ROOT, check, fail, lines, onus, parts, plain, short, today } from "./lib.mjs";

const FILE = `${APPROACHES}/text-to-checks.md`;
const PLAN = {
  When: ["The text for agents in a repository (`AGENTS.md`, skills, rule files, spec documents) has grown, or agents break a written rule again and again."],
  Steps: [
    "List each file with its size in bytes. List each claim in it.",
    "Give each claim one class. It says again what the code or the types say: delete it. A script can hold it: write the lint, the type or the test, then delete the text. It is a judgement: keep it, in as few words as possible.",
    "From the transcripts, count the times an agent opened each file. A file that no run opened is the first to delete.",
    "A failure that comes back becomes a test or a lint. It does not become new text.",
  ],
  Proof: ["For each rule moved to a script, a check that fails on a fixture that breaks the rule. A check that the bytes of agent text at the head are fewer than at the base. The project's tests pass. The sprint note has the list of step 1 with the class of each claim."],
  "Do not": [
    "Do not compare text sets with 3 runs on 1 or 2 tasks. Baseline v1 showed that n = 3 cannot judge. A comparison uses the trial as the unit, n from a pilot, and a rule written before the first run (`decisive-bench.md`).",
    "Do not use a model as the judge. Hidden tests give the grade.",
    "Do not delete judgement text with no comparison. Mark it `not verified` in the sprint note. The comparison costs money, so the owner starts it.",
    "Do not delete the text of a skill that is the product. Move its rules to the script where a script can hold them.",
  ],
  Source: ["A prompt the owner brought on 2026-12-05 (an audit of the text that agents read, with a blinded ablation)."],
};
const sentences = (s) => s.split(/(?<=\.)\s+(?=[A-Z(])/).map((x) => plain(x).replace(/\.$/, ""));

check(() => {
  today();
  const path = join(ROOT, FILE);
  if (!existsSync(path)) fail(`${FILE} is not there`);
  const text = readFileSync(path, "utf8");
  const got = parts(text);
  for (const name of PARTS) if (!(name in got)) fail(`${FILE} has no part \`## ${name}\` (its parts: ${Object.keys(got).join(", ") || "none"})`);

  for (const name of PARTS) {
    const body = plain(got[name]);
    let at = -1;
    for (const item of PLAN[name]) for (const s of sentences(item)) {
      const i = body.indexOf(s);
      if (i < 0) fail(`the ${name} part of ${FILE} lacks the plan's words "${s}"`);
      if (i < at) fail(`the ${name} part of ${FILE} has "${s}" out of the plan's order`);
      at = i;
    }
  }
  const steps = got.Steps.split("\n").filter((r) => /^\s*\d+[.)]\s/.test(r)).length;
  if (steps !== 4) fail(`the Steps part of ${FILE} has ${steps} numbered steps; the plan has 4`);
  const donts = got["Do not"].split("\n").filter((r) => /^\s*([-*]|\d+[.)])\s/.test(r)).length;
  if (donts !== 4) fail(`the Do not part of ${FILE} has ${donts} list items; the plan has 4`);
  if (lines(text) > 60) fail(`${FILE} has ${lines(text)} lines; 60 at most`);

  const r = onus(ROOT, "workflow", FILE);
  if (r.code !== 0) fail(`wanted exit 0 from \`onus workflow ${FILE}\`, got ${short(r)}`);
  return `${FILE} holds each sentence of the plan's When, Steps (4, in order), Proof, Do not (4) and Source, has ${lines(text)} lines, and \`onus workflow\` passes it (exit 0)`;
});
