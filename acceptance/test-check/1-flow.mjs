// level: surface
// Two checks (.mjs and .sh) state `test: test/app.test.mjs` and run that
// test file. `onus lock` takes them with the test file beside the sprint
// folder; the plan commit holds the test file; after the work `onus verify`
// passes and `onus ci --base main` passes.
import { appText, fail, fixture, plan, prove, runsTest, runsTestSh, TEST, testText } from "./lib.mjs";
const f = fixture();
let msg;
try {
  f.put(TEST, testText());
  f.put("acceptance/s1/1-app.mjs", runsTest(`// level: test\n// test: ${TEST}`));
  f.put("acceptance/s1/2-app.sh", runsTestSh(`# level: test\n# test: ${TEST}`));
  msg = plan(f) ?? prove(f, () => f.put("app.mjs", appText("hello")));
} finally { f.done(); }
if (msg) fail(`with two checks that state \`test: ${TEST}\` and the test file in the plan commit, ${msg}`);
console.log("A check states `test: <path>`: the plan commit holds the test file, and onus lock, onus verify and onus ci take it.");
