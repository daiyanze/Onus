// Real surface: `--setup` as in `onus ci`: the command runs in the copy, before a check runs there, with ONUS_ROOT,
// the path of the repository. The setup and the check write their folder to a log.
import { join } from "node:path";
import { check, fail, logLines, real, repo, tmp, wantReport } from "./lib.mjs";

check(() => {
  const log = join(tmp(), "log");
  const f = repo();
  f.plan("s1", { "1-hello.sh": `echo "check $PWD" >> "${log}"\ngrep -q hello a.txt && echo "a.txt says hello"\n` });
  f.work("s1", { "a.txt": "hello\n", "extra.txt": "more\n" });
  const start = logLines(log).length;
  const r = f.probe({}, "s1", "--setup", `echo "setup $PWD|$ONUS_ROOT" >> "${log}"`);
  wantReport(r, ["extra.txt"], ["a.txt"], "onus probe s1 --setup");
  const rows = logLines(log).slice(start).map((l) => { const [kind, ...p] = l.split(" "); const [dir, rootVar] = p.join(" ").split("|"); return { kind, dir: real(dir), rootVar }; });
  const copies = [...new Set(rows.filter((x) => x.kind === "check" && x.dir !== f.root).map((x) => x.dir))];
  if (!copies.length) fail(`no check ran in a copy; log: ${JSON.stringify(rows)}`);
  for (const dir of copies) {
    const s = rows.findIndex((x) => x.kind === "setup" && x.dir === dir);
    const c = rows.findIndex((x) => x.kind === "check" && x.dir === dir);
    if (s < 0 || s > c) fail(`the check ran in the copy ${dir} with no setup before it; log: ${JSON.stringify(rows)}`);
    if (real(rows[s].rootVar) !== f.root) fail(`the setup had ONUS_ROOT=${rows[s].rootVar}, wanted ${f.root}`);
  }
  if (rows.some((x) => x.kind === "setup" && x.dir === f.root)) fail("the setup ran in the repository, not in a copy");
  return `the setup ran in the copy before the checks (${copies.length} copy), with ONUS_ROOT set to the repository`;
});
