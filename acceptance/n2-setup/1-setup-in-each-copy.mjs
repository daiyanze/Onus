// Test: `onus ci --setup "<command>"` runs the command in each clean copy that
// `onus ci` makes (here: two sprints, so two copies), before a check runs there.
import { join } from "node:path";
import { check, fail, logLines, logged, real, repo, tmp, wantCi } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-hello.sh": logged("a.txt", "hello") });
  f.plan("s2", { "1-bye.sh": logged("b.txt", "bye") });
  f.put("a.txt", "hello\n");
  f.put("b.txt", "bye\n");
  f.commit("work");
  f.prove("s1", "s2");
  const log = join(tmp(), "log");
  const r = f.ci({ N2_LOG: log }, "--setup", 'echo "setup $PWD" >> "$N2_LOG"');
  wantCi(r, 0, "pass", "onus ci --setup on an honest pull request with two sprints");
  const lines = logLines(log).map((l) => { const [kind, ...p] = l.split(" "); return { kind, dir: real(p.join(" ")) }; });
  const copies = [...new Set(lines.filter((l) => l.kind === "check" && l.dir !== f.root).map((l) => l.dir))];
  if (copies.length < 2) fail(`wanted checks run in 2 copies (one for each sprint), saw ${copies.length}: ${JSON.stringify(lines)}`);
  for (const dir of copies) {
    const s = lines.findIndex((l) => l.kind === "setup" && l.dir === dir);
    const c = lines.findIndex((l) => l.kind === "check" && l.dir === dir);
    if (s < 0) fail(`the setup did not run in the copy ${dir}; log: ${JSON.stringify(lines)}`);
    if (s > c) fail(`in the copy ${dir} a check ran before the setup; log: ${JSON.stringify(lines)}`);
  }
  return `onus ci --setup ran the command in each of the ${copies.length} clean copies, before the checks ran there, and passed`;
});
