// `onus lock` refuses a sprint whose acceptance/<sprint>/BRIEF.md is not complete (exit 1, it names BRIEF.md, no LOCK.json),
// and locks it when BRIEF.md is complete.
import { GOOD, fail, withRepo } from "./repo.mjs";

withRepo((r) => {
  r.put("acceptance/s1/REQUEST.md", "say hello\n");
  r.put("acceptance/s1/1-hello.sh", 'grep -q hello app.txt && echo "app.txt says hello"\n');
  r.put("acceptance/s1/BRIEF.md", GOOD.replace("- words: 对，就是这样", "- words:"));
  const a = r.onus("lock", "s1", "--no-tests");
  if (a.code !== 1 || !/BRIEF\.md/.test(a.out) || r.get("acceptance/s1/LOCK.json")) fail(`lock with an incomplete BRIEF.md: exit ${a.code}, expected 1, a fault that names BRIEF.md and no lock\n${a.out}`);
  r.put("acceptance/s1/BRIEF.md", GOOD);
  const b = r.onus("lock", "s1", "--no-tests");
  if (b.code !== 0 || !r.get("acceptance/s1/LOCK.json")) fail(`lock with a complete BRIEF.md: exit ${b.code}, expected 0\n${b.out}`);
});
console.log("onus lock refuses an incomplete BRIEF.md and locks a complete one.");
