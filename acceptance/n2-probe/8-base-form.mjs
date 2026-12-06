// Real surface: `onus probe --base <ref>` probes each sprint that the diff from <ref> touches. Sprint s0 is on main
// (its work adds y.txt, which no check needs). The branch has s1 (check on a.txt, work adds one.txt) and s2 (check
// on b.txt, work adds two.txt). `onus probe --base main` names one.txt and two.txt, and not y.txt, a.txt, b.txt.
import { check, fail, names, repo } from "./lib.mjs";

check(() => {
  const f = repo({ base: { "z.txt": "z\n" } });
  f.git("checkout", "-q", "main");
  f.plan("s0", { "1-zed.sh": 'grep -q zed z.txt && echo "z.txt says zed"\n' });
  f.work("s0", { "z.txt": "zed\n", "y.txt": "why\n" }, []);
  f.git("checkout", "-q", "-B", "work");
  f.plan("s1", { "1-hello.sh": 'grep -q hello a.txt && echo "a.txt says hello"\n' });
  f.work("s1", { "a.txt": "hello\n", "one.txt": "1\n" }, []);
  f.plan("s2", { "1-bee.sh": 'grep -q bee b.txt && echo "b.txt says bee"\n' });
  f.work("s2", { "b.txt": "bee\n", "two.txt": "2\n" }, []);
  const r = f.probe({}, "--base", "main");
  const show = `\n${r.all.trim()}`;
  if (r.code !== 0) fail(`onus probe --base main gave exit ${r.code}, wanted 0${show}`);
  const missing = ["one.txt", "two.txt"].filter((p) => !names(r, p));
  if (missing.length) fail(`onus probe --base main does not name ${missing.join(", ")}${show}`);
  const extra = ["y.txt", "a.txt", "b.txt", "z.txt"].filter((p) => names(r, p));
  if (extra.length) fail(`onus probe --base main names ${extra.join(", ")}${show}`);
  return "onus probe --base main probes s1 and s2 (one.txt, two.txt), and not s0 of main (y.txt), with exit 0";
});
