// Criterion 9: `onus verify`: a kept check must pass at the head, like
// each other check. A kept check that changed after the plan commit is
// tamper. Proved on the real surface, in a temporary project: a kept
// behaviour check (`app.sh` prints 4) and a structure check (`lib/add.sh`
// is there) are locked and the plan commit is made. After a refactor that
// keeps the behaviour, `onus verify` gives pass (exit 0, 2 of 2 checks).
// After a refactor that breaks the behaviour, it gives fail (exit 1) and
// names the kept check. With the behaviour good again and one line added
// to the kept check, it gives tamper (exit 2) and names the kept check.
import { check, fail, fixture, locks, project, short } from "./lib.mjs";

const BEHAVIOUR = 'test "$(sh app.sh)" = 4 && echo "app.sh prints 4"\n';
const STRUCTURE = 'test -f lib/add.sh && echo "the sum is in lib/add.sh"\n';

check(() => {
  const p = project({ "app.sh": "echo $((2 + 2))\n" });
  p.sprint({ "1-behaviour.sh": BEHAVIOUR, "2-structure.sh": STRUCTURE });
  locks(p, "a behaviour check that passes now, kept, and a structure check that fails now", "--approach", "refactor", "--keep", "1-behaviour.sh");
  p.commit("plan: s");

  p.put("lib/add.sh", "echo $(($1 + $2))\n");
  p.put("app.sh", "sh lib/add.sh 2 2\n");
  p.commit("refactor");
  const good = p.run("verify", "s");
  if (good.code !== 0 || !/verify: pass, 2 of 2 checks pass/.test(good.text)) fail(`after a refactor that keeps the behaviour, wanted verify: pass, 2 of 2 checks (exit 0), got ${short(good)}`);

  p.put("app.sh", "sh lib/add.sh 2 3\n");
  p.commit("break the behaviour");
  const bad = p.run("verify", "s");
  if (bad.code !== 1 || !/FAIL 1-behaviour\.sh/.test(bad.text) || !/verify: fail, 1 of 2 checks pass/.test(bad.text)) fail(`with the behaviour broken at the head, wanted verify: fail (exit 1) that names the kept check 1-behaviour.sh, got exit ${bad.code} and "${bad.text.split("\n").join(" | ")}"`);

  p.put("app.sh", "sh lib/add.sh 2 2\n");
  p.commit("mend the behaviour");
  const again = p.run("verify", "s");
  if (again.code !== 0) fixture(`with the behaviour mended, verify gave ${short(again)}`);
  p.put("acceptance/s/1-behaviour.sh", `${BEHAVIOUR}# a new line\n`);
  p.commit("change the kept check");
  const tamper = p.run("verify", "s");
  if (tamper.code !== 2 || !/tamper: .*1-behaviour\.sh/.test(tamper.text)) fail(`with the kept check changed after the plan commit, wanted verify: tamper (exit 2) that names 1-behaviour.sh, got exit ${tamper.code} and "${tamper.text.split("\n").join(" | ")}"`);
  return "onus verify passes a kept check that passes at the head (exit 0, 2 of 2), fails when the kept check fails at the head (exit 1, the check named), and gives tamper when the kept check changed after the plan commit (exit 2, the check named)";
});
