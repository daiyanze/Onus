// Criterion 10: `onus ci`: a kept check must pass in a clean copy of the
// plan commit; when it fails there, the result is tamper. Each other check
// must fail there, as before. Proved on the real surface, in temporary
// projects, each with a kept behaviour check and a structure check, the
// plan commit, the work, and the evidence of `onus verify` in a commit:
// - honest: `onus ci --base base` gives pass (exit 0);
// - the kept check passed at the lock only with a file that was in no
//   commit then (`data.txt`): in the clean copy of the plan commit it
//   fails, and ci gives tamper (exit 2) and names the kept check;
// - the structure check failed at the lock only with a file that was in no
//   commit (`old.txt`): in the clean copy it passes, and ci gives tamper
//   (exit 2) and names that check, as before.
import { check, fail, fixture, locks, project, short } from "./lib.mjs";

const STRUCTURE = 'test -f lib/add.sh && echo "the sum is in lib/add.sh"\n';
const all = (r) => r.text.split("\n").join(" | ");

/** Lock with the kept check, make the plan commit of acceptance/ alone, do `work`, commit the evidence, run the gate. */
function gate(what, { behaviour, structure = STRUCTURE, before = () => {}, work }) {
  const p = project({ "app.sh": "echo $((2 + 2))\n" });
  p.sprint({ "1-behaviour.sh": behaviour, "2-structure.sh": structure });
  before(p);
  locks(p, what, "--approach", "refactor", "--keep", "1-behaviour.sh");
  p.commit("plan: s", "acceptance");
  work(p);
  p.put("lib/add.sh", "echo $(($1 + $2))\n");
  p.put("app.sh", "sh lib/add.sh 2 2\n");
  p.commit("refactor");
  const v = p.run("verify", "s");
  if (v.code !== 0) fail(`${what}: wanted verify: pass at the head before the gate runs, got ${short(v)}`);
  p.commit("evidence: s");
  return p.run("ci", "--base", "base");
}

check(() => {
  const BEHAVIOUR = 'test "$(sh app.sh)" = 4 && echo "app.sh prints 4"\n';
  const honest = gate("an honest refactor", { behaviour: BEHAVIOUR, work: () => {} });
  if (honest.code !== 0 || !/ci: s: pass/.test(honest.text)) fail(`for an honest refactor with a kept check, wanted ci: pass (exit 0), got exit ${honest.code} and "${all(honest)}"`);

  const early = gate("a kept check that passes only with a file in no commit", {
    behaviour: 'test -f data.txt && echo "data.txt is there"\n',
    before: (p) => p.put("data.txt", "4\n"),
    work: () => {},
  });
  if (early.code !== 2 || !/ci: s: tamper/.test(early.text) || !/tamper: .*1-behaviour\.sh/.test(early.text)) fail(`a kept check fails in a clean copy of the plan commit: wanted ci: tamper (exit 2) that names 1-behaviour.sh, got exit ${early.code} and "${all(early)}"`);

  const other = gate("a check with no --keep that fails only with a file in no commit", {
    behaviour: BEHAVIOUR,
    structure: 'test ! -f old.txt && echo "old.txt is gone"\n',
    before: (p) => p.put("old.txt", "old\n"),
    work: (p) => p.remove("old.txt"),
  });
  if (other.code !== 2 || !/tamper: passes at the plan commit: 2-structure\.sh/.test(other.text)) fail(`a check with no --keep passes in a clean copy of the plan commit: wanted ci: tamper (exit 2) with "passes at the plan commit: 2-structure.sh", got exit ${other.code} and "${all(other)}"`);
  if (/1-behaviour\.sh/.test(other.text)) fail(`the honest kept check is named in the tamper of another check: "${all(other)}"`);
  return "onus ci passes an honest refactor with a kept check (exit 0); gives tamper when the kept check fails in a clean copy of the plan commit (exit 2, the check named); and still gives tamper when a check with no --keep passes there (exit 2)";
});
