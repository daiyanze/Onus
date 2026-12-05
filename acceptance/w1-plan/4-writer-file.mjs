// Criterion (point 3): the writer's brief is a new file,
// `skills/onus/writer.md`, 40 lines at most. The steps Build, Verify and
// Deliver move there. The author's brief stays in `SKILL.md`: locked checks
// read it there. (The file itself is not made in this PR: check 1 holds that.)
import { blocks, fail, find, leadWriter, ok } from "./lib.mjs";

const units = blocks(leadWriter());
const file = find(units, [
  ["`skills/onus/writer.md`", /skills\/onus\/writer\.md/],
  ["40 lines at most", /\b40\b[^.]*\blines?\b/i],
]);
if (file.missing.length) fail(`no paragraph names the writer's brief file with its limit; it lacks: ${file.missing.join("; ")}`);
const steps = find(units, [
  ["Build", /\bBuild\b/],
  ["Verify", /\bVerify\b/],
  ["Deliver", /\bDeliver\b/],
  ["they move to `writer.md`", /writer\.md/],
]);
if (steps.missing.length) fail(`no paragraph moves the steps Build, Verify and Deliver to writer.md; it lacks: ${steps.missing.join("; ")}`);
const author = find(units, [
  ["the author's brief", /\bauthor['’]s brief\b/i],
  ["stays in `SKILL.md`", /SKILL\.md/],
  ["locked checks read it there", /\block(ed)?\b[^.]*\bchecks?\b|\bchecks?\b[^.]*\block/i],
]);
if (author.missing.length) fail(`no paragraph keeps the author's brief in SKILL.md for the locked checks; it lacks: ${author.missing.join("; ")}`);
ok("revision 9 names skills/onus/writer.md (40 lines at most) with Build, Verify, Deliver, and keeps the author's brief in SKILL.md for locked checks");
