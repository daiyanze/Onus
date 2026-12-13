// `onus lock <sprint> --redo` on a sprint with no lock is refused, says to lock with no --redo, and writes no lock.
import { fail, withRepo, LOCK } from "./repo.mjs";

for (const flags of [["--no-tests"], ["--tests", "node -e 0", "--confirm"]]) withRepo((r) => {
  const out = r.onus("lock", "s1", "--redo", ...flags);
  if (out.code === 0) fail(`--redo ${flags.join(" ")} with no lock exits 0: ${out.all.trim()}`);
  if (!/not locked/.test(out.err) || !/--redo/.test(out.err)) fail(`the refusal of --redo with no lock does not say "not locked" and name --redo: ${out.all.trim()}`);
  if (r.get(LOCK) !== null) fail("a refused --redo wrote LOCK.json");
});

console.log("onus lock --redo with no lock is refused and writes no lock.");
