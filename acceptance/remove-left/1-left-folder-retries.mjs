// level: test
// A removal that returns with no error and leaves the folder (as rmSync with
// `force` does on Node 24 when a writer deletes a file during the removal):
// removeDir tries again, and resolves to the count of tries when the folder
// is gone.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { removeDir } = await import(pathToFileURL(join(process.cwd(), "bench/lib/remove.mjs")).href);
const own = mkdtempSync(join(tmpdir(), "remove-left-"));
let msg = null;
try {
  const ws = join(own, "ws");
  mkdirSync(join(ws, ".git"), { recursive: true });
  writeFileSync(join(ws, "STATUS.md"), "completed\n");
  let calls = 0;
  const rm = (d, opts) => { calls++; if (calls >= 3) rmSync(d, opts); };
  const tries = await removeDir(ws, { tries: 5, waitMs: 0, rm });
  if (existsSync(ws)) msg = `removeDir resolved to ${tries} after ${calls} removal(s) and the folder is still there`;
  else if (tries !== 3 || calls !== 3) msg = `the folder is gone, but removeDir resolved to ${tries} after ${calls} removal(s), not 3 and 3`;
} catch (e) {
  msg = `removeDir threw: ${e.message}`;
} finally {
  rmSync(own, { recursive: true, force: true });
}
if (msg) { console.log(`FAIL: ${msg}`); process.exit(1); }
console.log("PASS: a removal that returns and leaves the folder is tried again until the folder is gone");
