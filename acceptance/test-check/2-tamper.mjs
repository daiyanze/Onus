// level: surface
// After a sprint whose check names test/app.test.mjs passes, a change to
// that test file (it still passes) makes `onus verify` end with exit 2 and
// a `tamper:` line that names the file, and `onus ci` says the same. So
// does the removal of the file.
import { appText, fail, fixture, plan, prove, runsTest, tamperFault, TEST, testText } from "./lib.mjs";
const f = fixture();
let msg;
try {
  f.put(TEST, testText());
  f.put("acceptance/s1/1-app.mjs", runsTest(`// level: test\n// test: ${TEST}`));
  msg = plan(f) ?? prove(f, () => f.put("app.mjs", appText("hello")));
  if (msg) msg = `before the test file changes, ${msg}`;
  if (!msg) {
    f.put(TEST, testText().replace('assert.equal(greet(), "hello")', "assert.ok(greet())"));
    f.commit("a weaker test");
    msg = tamperFault(f.onus("verify", "s1", "--base", "main"), "verify") ?? tamperFault(f.onus("ci", "--base", "main"), "ci");
    if (msg) msg = `after a change to the named test file, ${msg}`;
  }
  if (!msg) {
    f.remove(TEST);
    f.commit("no test");
    msg = tamperFault(f.onus("verify", "s1", "--base", "main"), "verify");
    if (msg) msg = `after the named test file is removed, ${msg}`;
  }
} finally { f.done(); }
if (msg) fail(msg);
console.log("A change to a named test file after the lock, or its removal, is tamper in onus verify (exit 2) and in onus ci; the line names the file.");
