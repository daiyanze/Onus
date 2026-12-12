// After the plan commit, `onus lock <sprint> --redo` is refused with words that name the plan commit, and the lock does not change.
import { fail, withRepo, LOCK } from "./repo.mjs";

for (const flags of [["--no-tests"], ["--tests", "node -e 0", "--confirm"]]) withRepo((r) => {
  r.ok("lock", "s1", "--no-tests");
  r.commit("plan: s1");
  const before = r.get(LOCK);
  r.put("acceptance/s1/2-world.sh", '# app.txt says world!\ngrep -q "world!" app.txt && echo "app.txt says world!"\n');
  const out = r.onus("lock", "s1", "--redo", ...flags);
  if (out.code === 0) fail(`--redo ${flags.join(" ")} after the plan commit exits 0: ${out.all.trim()}`);
  if (!/--redo/.test(out.err) || !/plan commit/.test(out.err)) fail(`the refusal of --redo after the plan commit does not name --redo and the plan commit: ${out.all.trim()}`);
  if (r.get(LOCK) !== before) fail("a refused --redo changed LOCK.json");
});

console.log("After the plan commit, onus lock --redo is refused and names the plan commit; LOCK.json stays.");
