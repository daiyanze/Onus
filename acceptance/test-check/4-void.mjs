// level: surface
// A voided check releases its named test file: after `onus lock --void`,
// the file changes, and `onus verify` and `onus ci` pass. When another live
// check names the same file, the file is not released: a change to it is
// tamper.
import { appText, fail, fixture, last, plan, PLAIN, prove, runsTest, runsTestSh, tamperFault, TEST, testText } from "./lib.mjs";
const voidOne = (f) => { const v = f.onus("lock", "s1", "--void", "1-app.mjs", "--reason", "The check wants a wrong word."); f.commit("void 1"); return v.exit === 0 ? null : `onus lock --void ended with exit ${v.exit}: ${last(v.all)}`; };
let msg;
// The file of the voided check alone: released.
let f = fixture();
try {
  f.put(TEST, testText("helo"));
  f.put("acceptance/s1/1-app.mjs", runsTest(`// level: test\n// test: ${TEST}`));
  f.put("acceptance/s1/2-plain.mjs", PLAIN);
  msg = plan(f) ?? voidOne(f) ?? prove(f, () => { f.put("app.mjs", appText("hello")); f.put(TEST, testText("hello")); });
  if (msg) msg = `with the named test file changed after its one check is voided, ${msg}`;
} finally { f.done(); }
if (msg) fail(msg);
// Another live check names the file: not released.
f = fixture();
try {
  f.put(TEST, testText());
  f.put("acceptance/s1/1-app.mjs", runsTest(`// level: test\n// test: ${TEST}`));
  f.put("acceptance/s1/2-app.sh", runsTestSh(`# level: test\n# test: ${TEST}`));
  msg = plan(f) ?? voidOne(f) ?? prove(f, () => f.put("app.mjs", appText("hello")));
  if (msg) msg = `with two checks that name the test file and one voided, before the file changes, ${msg}`;
  if (!msg) {
    f.put(TEST, testText().replace('assert.equal(greet(), "hello")', "assert.ok(greet())"));
    f.commit("a weaker test");
    msg = tamperFault(f.onus("verify", "s1", "--base", "main"), "verify");
    if (msg) msg = `a live check still names the test file; after a change to it, ${msg}`;
  }
} finally { f.done(); }
if (msg) fail(msg);
console.log("A voided check releases its named test file; a file that another live check names stays held, and a change to it is tamper.");
