// Criterion 3: LOCK and the evidence name the approach. In a temporary
// project, `onus lock <sprint> --no-tests --approach text-to-checks` (a
// shipped approach) exits 0 and LOCK.json names text-to-checks; after the
// work, `onus verify` passes and evidence/<sprint>.md names it outside the
// request. A sprint locked with no --approach has no approach in its lock.
import { check, fail, lockAndVerify, project, short, sprint } from "./lib.mjs";

const NAME = "text-to-checks";

check(() => {
  const p = project();
  const { lockText, evidence } = lockAndVerify(p, "s1", NAME);
  const lock = JSON.parse(lockText);
  const { request, ...rest } = lock;
  if (!JSON.stringify(rest).includes(NAME)) fail(`LOCK.json of a sprint locked with --approach ${NAME} does not name it: ${lockText.slice(0, 300)}`);
  const outside = evidence.split("\n").filter((l) => !l.startsWith(">")).join("\n");
  if (!outside.includes(NAME)) fail(`evidence/s1.md does not name the approach ${NAME}`);

  sprint(p, "s2");
  p.put("acceptance/s2/1-done.mjs", 'import { existsSync } from "node:fs";\nif (!existsSync("done2.txt")) { console.error("no done2.txt"); process.exit(1); }\nconsole.log("done2.txt is there");\n');
  const plain = p.onus("lock", "s2", "--no-tests");
  if (plain.code !== 0) fail(`\`onus lock s2 --no-tests\` with no approach: wanted exit 0, got ${short(plain)}`);
  if ((p.read("acceptance/s2/LOCK.json") ?? "").includes(NAME)) fail("a sprint locked with no --approach names an approach in its LOCK.json");
  return `onus lock --approach ${NAME} writes the name into LOCK.json, onus verify writes it into the evidence, and a lock with no --approach names none`;
});
