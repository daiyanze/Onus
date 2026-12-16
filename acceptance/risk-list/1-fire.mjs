// onus risks <sprint> prints the items of acceptance/RISKS.md that the work fires (a path glob on a changed file, a /regex/
// on an added line) and no other; it exits 1 while a fired item has no answer, naming it, and 0 when each has one.
// With no acceptance/RISKS.md it says so and exits 0.
import { fail, sprintWithWork } from "./risks.mjs";
import { withRepo } from "./repo.mjs";

withRepo("main", (r) => {
  sprintWithWork(r, "s1");
  const a = r.onus(["risks", "s1"]), out = `${a.out}${a.err}`;
  if (!out.includes("Does an old data file still load?")) fail(`onus risks: the path item K1 does not fire for data/users.json:\n${out}`);
  if (!out.includes("Is the new variable in the README")) fail(`onus risks: the regex item K2 does not fire for process.env.PORT:\n${out}`);
  if (out.includes("docs examples")) fail(`onus risks: the item K3 fires with no docs change:\n${out}`);
  if (a.code !== 1 || !/K1/.test(out) || !/K2/.test(out)) fail(`onus risks with two items and no answer: exit ${a.code}, expected 1 with K1 and K2 named:\n${out}`);
  r.put("acceptance/s1/RISK-ANSWERS.md", "- K1: none: the work only adds a new file, no old file is read\n");
  const b = r.onus(["risks", "s1"]);
  if (b.code !== 1 || !`${b.out}${b.err}`.includes("K2") ) fail(`onus risks with K2 not answered: exit ${b.code}, expected 1 naming K2:\n${b.out}${b.err}`);
  r.put("acceptance/s1/RISK-ANSWERS.md", "- K1: none: the work only adds a new file, no old file is read\n- K2: check 2-world.sh\n");
  const c = r.onus(["risks", "s1"]);
  if (c.code !== 0) fail(`onus risks with each item answered: exit ${c.code}, expected 0:\n${c.out}${c.err}`);
});

withRepo("onus/s2", (r) => {
  r.git(["checkout", "-q", "main"]); r.git(["checkout", "-q", "onus/s2"]);
  r.put("acceptance/s2/REQUEST.md", "say hello\n");
  r.put("acceptance/s2/1-hello.sh", 'grep -q hello app.txt && echo "app.txt says hello"\n');
  if (r.onus(["lock", "s2", "--no-tests"]).code !== 0) fail("lock s2 failed");
  r.commit("plan: s2");
  r.put("app.txt", "hello\n");
  r.commit("work");
  const d = r.onus(["risks", "s2"]);
  if (d.code !== 0 || !/no acceptance\/RISKS\.md/i.test(`${d.out}${d.err}`)) fail(`onus risks with no list: exit ${d.code}, expected 0 and "no acceptance/RISKS.md":\n${d.out}${d.err}`);
});

console.log("onus risks prints only the items that the work fires, exits 1 naming each one with no answer, 0 when each is answered or there is no list.");
