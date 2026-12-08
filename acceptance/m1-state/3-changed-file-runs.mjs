// level: surface
// A change of one work file, then `onus verify`: the checks run. After two verifies on one state (1 run of the
// check), app.txt changes and still says hello; the next verify runs the check (2 runs) and passes.
import { check, done, fail, twice } from "./lib.mjs";

check(() => {
  const f = done();
  twice(f);
  f.put("app.txt", "hello, world\n");
  const r = f.onus("verify", "s1");
  if (f.seen("passes") !== 2 || r.code !== 0 || !r.result.startsWith("verify: pass")) fail(`after a change of app.txt: wanted the check at 2 runs and pass; got ${f.seen("passes")} runs, exit ${r.code}, "${r.result}"`);
  return `after a change of one work file, onus verify ran the check again (2 runs) and passed`;
});
