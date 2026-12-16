// An answer names a live check of the lock or says none with a reason; another answer is refused.
// RISK-ANSWERS.md after the plan commit is not tamper: verify still passes.
import { fail, sprintWithWork } from "./risks.mjs";
import { withRepo } from "./repo.mjs";

withRepo("main", (r) => {
  sprintWithWork(r, "s1");
  for (const bad of ["- K1: check 9-nope.mjs\n- K2: none: no new variable in the docs\n", "- K1: none:\n- K2: none: no new variable in the docs\n"]) {
    r.put("acceptance/s1/RISK-ANSWERS.md", bad);
    const a = r.onus(["risks", "s1"]);
    if (a.code !== 1 || !`${a.out}${a.err}`.includes("K1")) fail(`onus risks with the answer "${bad.split("\n")[0]}": exit ${a.code}, expected 1 naming K1:\n${a.out}${a.err}`);
  }
  r.put("acceptance/s1/RISK-ANSWERS.md", "- K1: check 1-hello.sh\n- K2: none: the port has a default in server.js\n");
  if (r.onus(["risks", "s1"]).code !== 0) fail("onus risks with a live check and a none with a reason: not exit 0");
  r.commit("answers");
  const v = r.onus(["verify", "s1"]);
  if (v.code !== 0 || /tamper|not locked/.test(v.out)) fail(`verify with RISK-ANSWERS.md committed after the plan commit: exit ${v.code}\n${v.out}`);
});

console.log("onus risks takes an answer that names a live check or says none with a reason, refuses others, and RISK-ANSWERS.md is not tamper.");
