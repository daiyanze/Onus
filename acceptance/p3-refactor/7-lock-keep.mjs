// Criterion 7: `onus lock <sprint> --approach refactor --keep <file>`
// locks a check that passes now. `--keep` can be given more than one time.
// `LOCK.json` marks each kept check. Proved on the real surface, in
// temporary projects that have their own `.onus/approaches/refactor.md`:
// with one check that passes now and one that fails now, the lock with
// `--keep` of the passing check ends with exit 0, and LOCK.json marks that
// check and no other; with two passing checks and two `--keep`, it marks
// those two and not the failing one; a lock with no `--keep` marks none.
// A mark is a key with "keep" or "kept" (see `kept` in lib.mjs).
import { PASSES, check, fail, failsUntil, fixture, kept, locks, project } from "./lib.mjs";

const same = (a, b) => a.join(" ") === b.join(" ");

check(() => {
  const plain = project();
  plain.sprint({ "1-new.sh": failsUntil("done.txt") });
  const r = plain.run("lock", "s", "--no-tests", "--approach", "refactor");
  if (r.code !== 0) fixture(`a lock with the approach refactor of the project and one failing check gave exit ${r.code}: ${r.text}`);

  const one = project();
  one.sprint({ "1-behaviour.sh": PASSES, "2-structure.sh": failsUntil("lib/add.sh") });
  const a = locks(one, "one check that passes now, kept, and one that fails now", "--approach", "refactor", "--keep", "1-behaviour.sh");
  if (!same(kept(a), ["1-behaviour.sh"])) fail(`LOCK.json marks [${kept(a).join(", ")}] as kept; wanted [1-behaviour.sh]: ${JSON.stringify(a.checks)}`);
  if (a.approach !== "refactor") fail(`LOCK.json has the approach ${JSON.stringify(a.approach)}; wanted "refactor"`);
  for (const f of ["1-behaviour.sh", "2-structure.sh"]) if (!a.files?.[f]) fail(`LOCK.json has no hash of ${f}`);

  const two = project();
  two.sprint({ "1-behaviour.sh": PASSES, "2-output.sh": PASSES, "3-structure.sh": failsUntil("lib/add.sh") });
  const b = locks(two, "two checks that pass now, each kept, and one that fails now", "--approach", "refactor", "--keep", "1-behaviour.sh", "--keep", "2-output.sh");
  if (!same(kept(b), ["1-behaviour.sh", "2-output.sh"])) fail(`with two --keep, LOCK.json marks [${kept(b).join(", ")}] as kept; wanted [1-behaviour.sh, 2-output.sh]`);
  if (kept(plain.lock()).length) fail(`a lock with no --keep marks [${kept(plain.lock()).join(", ")}] as kept`);
  return "onus lock --approach refactor --keep locks a check that passes now (exit 0); with two --keep it locks two; LOCK.json marks each kept check and no other check";
});
