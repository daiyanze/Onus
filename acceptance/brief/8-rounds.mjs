// `onus brief <name>` on a complete brief starts the next round: Confirmed keeps "- round <n>: <words>", "- words:" is empty again,
// and the Interview gets "--- round <n+1> ---". The cap of 10 questions counts only the questions of the current round, the
// numbers go on (Q7, Q8, ...). On a brief that is not complete it writes nothing and exits 1 (finish the round first).
import { GOOD, fail, withRepo } from "./repo.mjs";

const qs = (from, n) => Array.from({ length: n }, (_, i) => `Q${from + i}: 这一条还要改吗？\nA${from + i}: 不用。\n`).join("");
withRepo((r) => {
  r.put(".onus/t.brief.md", GOOD);
  const a = r.onus("brief", "t");
  if (a.code !== 0) fail(`onus brief t on a complete brief: exit ${a.code}, expected 0\n${a.out}`);
  const t2 = r.get(".onus/t.brief.md");
  if (!/^- round 1: 对，就是这样$/m.test(t2) || !/^- words:\s*$/m.test(t2) || !/^--- round 2 ---$/m.test(t2)) fail(`round 2 is not started: Confirmed needs "- round 1: 对，就是这样" and an empty "- words:", the Interview "--- round 2 ---"\n${t2}`);
  const b = r.onus("brief", "--check", ".onus/t.brief.md");
  if (b.code !== 1 || b.out.trim().split("\n").length !== 1 || !/words/.test(b.out)) fail(`--check at the start of round 2: exit ${b.code}, expected 1 and one fault for the words\n${b.out}`);
  const again = r.onus("brief", "t");
  if (again.code !== 1 || r.get(".onus/t.brief.md") !== t2) fail(`onus brief t on round 2 that is not complete: exit ${again.code}, expected 1 and no change`);
  const done = (n) => t2.replace("--- round 2 ---\n", `--- round 2 ---\n${qs(7, n)}`).replace(/^- words:\s*$/m, "- words: 这次是最好的");
  const ten = r.check(done(10));
  if (ten.code !== 0) fail(`round 2 with 10 questions (16 in all): exit ${ten.code}, expected 0\n${ten.out}`);
  const eleven = r.check(done(11));
  if (eleven.code !== 1 || !/10/.test(eleven.out)) fail(`round 2 with 11 questions: exit ${eleven.code}, expected 1 and a fault that names 10\n${eleven.out}`);
  r.put(".onus/t.brief.md", done(10));
  const c = r.onus("brief", "t");
  if (c.code !== 0 || !/^- round 2: 这次是最好的$/m.test(r.get(".onus/t.brief.md")) || !/^--- round 3 ---$/m.test(r.get(".onus/t.brief.md"))) fail(`round 3 is not started: exit ${c.code}\n${r.get(".onus/t.brief.md")}`);
});
console.log("onus brief <name> starts the next round on a complete brief; the cap of 10 questions is for each round.");
