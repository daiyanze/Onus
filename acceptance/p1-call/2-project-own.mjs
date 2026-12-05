// Criterion 2: a project's own approach is in `.onus/approaches/`, read
// before the shipped ones. In a temporary project with its own approach
// (`.onus/approaches/own-rename-way.md`, and its INDEX.md), `onus lock
// --approach own-rename-way` is accepted and the lock and the evidence name
// it; a name that is in neither the project's folder nor the shipped one is
// refused (exit not 0, the output names it, no LOCK.json). Step 2 of
// skills/onus/SKILL.md names `.onus/approaches/` before the shipped index.
import { check, fail, lockAndVerify, project, short, steps } from "./lib.mjs";

const OWN = "own-rename-way";
const APPROACH = `# Approach: ${OWN}

## When

A request asks to rename a thing across the code.

## Steps

1. List each use of the old name.
2. Rename one use at a time, and run the tests after each.

## Proof

- A check that fails while the old name is still in the code.

## Do not

- Do not rename in generated files: the generator writes them again.

## Source

Real use: the rename of the store module.
`;

check(() => {
  const p = project();
  p.put(`.onus/approaches/${OWN}.md`, APPROACH);
  p.put(".onus/approaches/INDEX.md", `# Approaches\n\n- \`${OWN}\`: a request asks to rename a thing across the code.\n`);
  p.commit("own approach");
  const { lockText, evidence } = lockAndVerify(p, "own", OWN);
  if (!lockText.includes(OWN)) fail(`LOCK.json of a sprint locked with --approach ${OWN} does not name it: ${lockText.slice(0, 300)}`);
  if (!evidence.includes(OWN)) fail(`evidence/own.md does not name the approach ${OWN}`);

  p.put("acceptance/bad/REQUEST.md", "Write the file other.txt.\n");
  p.put("acceptance/bad/1-other.mjs", 'import { existsSync } from "node:fs";\nif (!existsSync("other.txt")) { console.error("no other.txt"); process.exit(1); }\nconsole.log("other.txt is there");\n');
  const bad = p.onus("lock", "bad", "--no-tests", "--approach", "no-such-way");
  if (bad.code === 0) fail(`\`onus lock bad --approach no-such-way\` (no such approach in .onus/approaches/ or the shipped ones): wanted an exit that is not 0, got ${short(bad)}`);
  if (!bad.text.includes("no-such-way")) fail(`the refusal of the unknown approach does not name it: got ${short(bad)}`);
  if (p.read("acceptance/bad/LOCK.json")) fail("a refused --approach still wrote LOCK.json");

  const two = steps()[2] ?? "";
  const own = two.indexOf(".onus/approaches/");
  const shipped = two.search(/(?<!\.onus\/)approaches\//);
  if (own < 0) fail(`step 2 of skills/onus/SKILL.md does not name .onus/approaches/: "${two}"`);
  const ownFirst = shipped < 0 || own <= shipped || /\.onus\/approaches\/[^.]*\b(first|before)\b/i.test(two);
  if (!ownFirst) fail(`step 2 of skills/onus/SKILL.md does not read .onus/approaches/ before the shipped approaches: "${two}"`);
  return `a project's own approach in .onus/approaches/ is accepted by onus lock --approach and named in LOCK.json and the evidence; an unknown name is refused with its name; SKILL.md step 2 reads .onus/approaches/ before the shipped ones`;
});
