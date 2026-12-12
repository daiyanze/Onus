// --redo does not go with --add or --confirmed: each is refused with words that name --redo, and the lock does not change.
// The usage line of onus names --redo.
import { fail, withRepo, LOCK } from "./repo.mjs";

withRepo((r) => {
  r.ok("lock", "s1", "--no-tests", "--confirm");
  const before = r.get(LOCK);
  r.put("acceptance/s1/3-bang.sh", '# app.txt says bang\ngrep -q bang app.txt && echo "app.txt says bang"\n');
  for (const extra of [["--add", "3-bang.sh"], ["--confirmed", "yes"]]) {
    const out = r.onus("lock", "s1", "--redo", ...extra);
    if (out.code === 0 || !/--redo/.test(out.err)) fail(`--redo with ${extra[0]} is not refused with words that name --redo: exit ${out.code}: ${out.all.trim()}`);
    if (r.get(LOCK) !== before) fail(`--redo with ${extra[0]} changed LOCK.json`);
  }
  const usage = r.onus("lock");
  if (!/^usage: onus lock <sprint> .*--redo/m.test(usage.err)) fail(`the usage line of onus lock does not name --redo: ${usage.all.trim()}`);
});

console.log("--redo is refused with --add and with --confirmed, and the usage line names it.");
