// level: surface
// A check whose test file has a wrong assertion is voided with a
// replacement that names the same path, with the corrected content. The
// sprint then passes in `onus verify` and `onus ci`, and the lock holds the
// corrected content: a later change to the file is tamper.
import { appText, fail, fixture, last, plan, prove, runsTest, tamperFault, TEST, testText } from "./lib.mjs";
const f = fixture();
let msg;
try {
  f.put(TEST, testText("helo"));
  f.put("acceptance/s1/1-app.mjs", runsTest(`// level: test\n// test: ${TEST}`));
  msg = plan(f);
  if (!msg) {
    f.put(TEST, testText("hello"));
    f.put("acceptance/s1/2-app.mjs", runsTest(`// level: test\n// test: ${TEST}\n// The word is hello.`));
    const v = f.onus("lock", "s1", "--void", "1-app.mjs", "--reason", "The test wants a wrong word.", "--replace", "2-app.mjs");
    if (v.exit !== 0) msg = `onus lock --void --replace ended with exit ${v.exit}: ${last(v.all)}`;
    f.commit("void 1, replaced by 2");
  }
  msg ??= prove(f, () => f.put("app.mjs", appText("hello")));
  if (msg) msg = `with a replacement that names the same test file, with corrected content, ${msg}`;
  if (!msg) {
    f.put(TEST, testText().replace('assert.equal(greet(), "hello")', "assert.ok(greet())"));
    f.commit("a weaker test");
    msg = tamperFault(f.onus("verify", "s1", "--base", "main"), "verify");
    if (msg) msg = `the replacement names the test file; after a change to it, ${msg}`;
  }
} finally { f.done(); }
if (msg) fail(msg);
console.log("A replacement of a voided check names the same test file with corrected content: the lock holds the new content, and a later change is tamper.");
