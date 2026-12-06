// Work that verify calls blocked (a good BLOCKED.md): `onus run` verifies first and returns with 0 starts,
// exit 3, last line `onus run: blocked ... after 0 starts. ...`.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  f.put("acceptance/s1/BLOCKED.md", "criterion: 1-hello.sh\nmissing: the word\ntried: everything\n");
  const r = f.run('echo start >> "$OUT/starts"', 'echo continue >> "$OUT/starts"');
  const starts = f.seen("starts").length;
  if (starts !== 0 || r.code !== 3 || !/^onus run: blocked\b.* after 0 starts\./.test(r.last)) fail(`wanted 0 starts, exit 3, last line "onus run: blocked ... after 0 starts. ..."; got ${starts} starts, exit ${r.code}, last line "${r.last}"`);
  return `blocked work: onus run makes 0 starts, exit 3, "${r.last.split(".")[0]}."`;
});
