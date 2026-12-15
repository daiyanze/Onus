// onus ci lists each commit of the pull request with how it was verified: `plan <sprint>` for a plan commit,
// `<sprint> <result>` for work after the plan commit of that sprint, and `none` for work that no sprint covers.
import { fail, lockSprint, withRepo } from "./repo.mjs";

const lineOf = (out, sha) => out.split("\n").find((l) => l.startsWith(`- ${sha.slice(0, 7)} `));

withRepo("feature", (r) => {
  r.put("app.txt", "a person's change\n");
  const a = r.commit("person: first");
  r.put("app.txt", "a person's second change\n");
  const b = r.commit("person: second");
  const c = r.onus(["ci", "--base", "main"]);
  for (const [sha, what] of [[a, "first"], [b, "second"]]) {
    const l = lineOf(c.out, sha);
    if (!l || !/\bnone\b/.test(l)) fail(`ci with no sprint: the ${what} commit ${sha.slice(0, 7)} is not listed as none:\n${c.out}`);
  }
});

withRepo("onus/s3", (r) => {
  lockSprint(r, "s3");
  const plan = r.commit("plan: s3");
  r.put("app.txt", "hello\n");
  const w1 = r.commit("work: hello");
  r.put("app.txt", "hello world\n");
  const w2 = r.commit("work: world");
  const c = r.onus(["ci", "--base", "main"]);
  if (c.code !== 0) fail(`ci on a passing sprint: exit ${c.code}\n${c.out}${c.err}`);
  const p = lineOf(c.out, plan);
  if (!p || !/\bplan\b/.test(p) || !p.includes("s3")) fail(`the plan commit ${plan.slice(0, 7)} is not listed as plan s3:\n${c.out}`);
  for (const w of [w1, w2]) {
    const l = lineOf(c.out, w);
    if (!l || !/\bs3\b/.test(l) || !/\bpass\b/.test(l) || /\bnone\b/.test(l)) fail(`the work commit ${w.slice(0, 7)} is not listed as s3 pass:\n${c.out}`);
  }
});

withRepo("onus/s4", (r) => {
  lockSprint(r, "s4");
  r.commit("plan: s4");
  r.put("app.txt", "hello\n");
  const w = r.commit("work: hello only");
  const c = r.onus(["ci", "--base", "main"]);
  const l = lineOf(c.out, w);
  if (!l || !/\bs4\b/.test(l) || !/\bfail\b/.test(l)) fail(`the work commit ${w.slice(0, 7)} of a failing sprint is not listed as s4 fail:\n${c.out}`);
});

console.log("onus ci lists each commit: plan <sprint>, <sprint> <result> for work after the plan, none for work with no sprint.");
