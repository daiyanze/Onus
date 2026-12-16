// onus risks --stale --last <n> lists the risk items that fire in none of the last n first-parent commits, and not the
// items that fire; it needs no sprint and exits 0.
import { fail, withRepo } from "./repo.mjs";

const LIST = "# Risks\n\n- K1 | data/**/*.json | Does an old data file still load? | from: #12, #30\n- K2 | docs/*.md | Do the docs examples still run? | from: #3, #4\n- K3 | /process\\.env\\./ | Is the variable documented? | from: #7, #9\n";

withRepo("main", (r) => {
  r.put("acceptance/RISKS.md", LIST);
  r.put("docs/old.md", "old\n");
  r.commit("risks and old docs");
  for (const [f, t] of [["data/a.json", "{}\n"], ["server.js", "const p = process.env.PORT;\n"], ["data/b.json", "[]\n"]]) { r.put(f, t); r.commit(`change ${f}`); }
  const a = r.onus(["risks", "--stale", "--last", "3"]), out = `${a.out}${a.err}`;
  if (a.code !== 0) fail(`onus risks --stale --last 3: exit ${a.code}, expected 0:\n${out}`);
  const line = (id) => out.split("\n").find((l) => l.startsWith(`- ${id} `));
  if (!line("K2") || !/stale/i.test(line("K2"))) fail(`onus risks --stale --last 3 does not list K2 (docs, no change in the last 3) as stale:\n${out}`);
  if (line("K1") && /stale/i.test(line("K1"))) fail(`K1 fired twice in the last 3 commits but is listed as stale:\n${out}`);
  if (line("K3") && /stale/i.test(line("K3"))) fail(`K3 (regex) fired in the last 3 commits but is listed as stale:\n${out}`);
  const b = r.onus(["risks", "--stale", "--last", "4"]);
  if (/^- K2 .*stale/im.test(b.out)) fail(`with --last 4 the docs commit is in the window, but K2 is still stale:\n${b.out}`);
});

console.log("onus risks --stale lists the risk items that fired in none of the last n commits, with no sprint, exit 0.");
