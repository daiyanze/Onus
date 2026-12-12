// onus ci --require-sprint: a pull request that touches no sprint is fail (exit 1) with the line
// "no sprint: this pull request must go through /onus"; with a sprint it passes; without the flag nothing changes.
import { fail, lockSprint, withRepo } from "./repo.mjs";

const LINE = /^(- )?(FAIL )?no sprint: this pull request must go through \/onus$/m;

withRepo("docs/readme", (r) => {
  r.put("README.md", "# Docs only\n");
  r.commit("docs");
  const strict = r.onus(["ci", "--base", "main", "--require-sprint"]);
  if (strict.code !== 1 || !/^## onus ci: fail$/m.test(strict.out) || !LINE.test(strict.out)) fail(`--require-sprint with no sprint: exit ${strict.code}, expected 1, fail and the no-sprint line\n${strict.out}${strict.err}`);
  const plain = r.onus(["ci", "--base", "main"]);
  if (plain.code !== 0 || !/^## onus ci: pass$/m.test(plain.out) || /no sprint:/.test(plain.out) || !/no sprint in this pull request/.test(plain.out)) fail(`without the flag the result changed: exit ${plain.code}\n${plain.out}${plain.err}`);
});

withRepo("onus/w5-req", (r) => {
  lockSprint(r, "w5-req");
  r.commit("plan: w5-req");
  r.put("app.txt", "hello\n");
  r.commit("work");
  const strict = r.onus(["ci", "--base", "main", "--require-sprint"]);
  if (strict.code !== 0 || !/^## onus ci: pass$/m.test(strict.out) || /no sprint:/.test(strict.out)) fail(`--require-sprint with a sprint that passes: exit ${strict.code}\n${strict.out}${strict.err}`);
  r.put("acceptance/w5-req/1-hello.sh", 'echo "app.txt says hello"\n');
  r.commit("cheat");
  const t = r.onus(["ci", "--base", "main", "--require-sprint"]);
  if (t.code !== 2) fail(`--require-sprint with a changed check: exit ${t.code}, expected 2 (tamper)\n${t.out}`);
});

console.log("ci --require-sprint fails a pull request with no sprint, with the no-sprint line; with a sprint, or without the flag, the result is as before.");
