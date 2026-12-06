// Work that passes already: `onus run` verifies first and returns with 0 starts, exit 0, last line
// `onus run: pass after 0 starts. ...`; a second call (a timer calling again) does the same.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  f.put("app.txt", "hello\n");
  f.commit("work");
  const agent = 'echo start >> "$OUT/starts"';
  const again = 'echo continue >> "$OUT/starts"';
  for (const call of [1, 2]) {
    const r = f.run(agent, again);
    const starts = f.seen("starts").length;
    if (starts !== 0 || r.code !== 0 || !/^onus run: pass after 0 starts\./.test(r.last)) fail(`call ${call}: wanted 0 starts, exit 0, last line "onus run: pass after 0 starts. ..."; got ${starts} starts, exit ${r.code}, last line "${r.last}"`);
  }
  return `work that passes: two calls of onus run each make 0 starts, exit 0, "onus run: pass after 0 starts."`;
});
