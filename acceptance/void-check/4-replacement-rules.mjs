// level: surface
// The replacement: a new check file of the sprint, which must fail at the plan commit (run in a clean copy of the plan
// commit with the sprint folder as the work tree has it), need not fail at the head, and must state the level of the
// voided check or a stronger one. A fixture repository; the voided check 3 states the level `test`. Refused, with
// LOCK.json the same: a replacement that passes at the plan commit, a replacement of a weaker level (structure), a
// locked check as the replacement. Taken: a replacement of a stronger level (surface) that fails at the plan commit
// and passes at the head.
import { check, checkBody, fail, repo } from "./lib.mjs";

check(() => {
  const f = repo({ work: "hello\npages 26\ncolour blue\n" });
  const args = (file) => ["--void", "3-colour.mjs", "--reason", "the request names no colour", "--replace", file];
  // Passes at the plan commit too: the sprint folder holds REQUEST.md there.
  f.put("acceptance/s1/4-early.mjs", '// level: test\nimport { readFileSync } from "node:fs";\nreadFileSync("acceptance/s1/REQUEST.md");\nconsole.log("the request is there");\n');
  f.refused("a replacement that passes at the plan commit", ...args("4-early.mjs"));
  f.put("acceptance/s1/5-weak.mjs", checkBody("structure", "colour blue", "5-weak.mjs"));
  f.refused("a replacement of the level structure for a voided test check", ...args("5-weak.mjs"));
  f.refused("a locked check as the replacement", ...args("1-pages.mjs"));
  f.put("acceptance/s1/6-colour.mjs", checkBody("surface", "colour blue", "6-colour.mjs"));
  f.voids("3-colour.mjs", "the request names no colour", "6-colour.mjs");
  if (!f.lockText().includes("6-colour.mjs")) fail("the void with the replacement 6-colour.mjs was taken, and LOCK.json does not name 6-colour.mjs");
  return "A replacement that passes at the plan commit, of a weaker level, or not new is refused with no change to the lock; a stronger one that fails at the plan commit and passes at the head is taken.";
});
