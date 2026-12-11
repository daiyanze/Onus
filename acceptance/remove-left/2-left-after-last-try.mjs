// level: test
// When each removal returns with no error and the folder is still there after
// the last try, removeDir throws: the code is ENOTEMPTY, the message names the
// folder, and the removal was called `tries` times.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { removeDir } = await import(pathToFileURL(join(process.cwd(), "bench/lib/remove.mjs")).href);
const own = mkdtempSync(join(tmpdir(), "remove-left-"));
let msg = null;
try {
  const ws = join(own, "ws");
  mkdirSync(ws);
  let calls = 0;
  let thrown = null;
  let tries;
  try { tries = await removeDir(ws, { tries: 4, waitMs: 0, rm: () => { calls++; } }); } catch (e) { thrown = e; }
  if (!thrown) msg = `removeDir resolved to ${tries} after ${calls} removal(s); the folder is still there and nothing was thrown`;
  else if (thrown.code !== "ENOTEMPTY") msg = `the error has the code ${thrown.code}, not ENOTEMPTY: ${thrown.message}`;
  else if (!thrown.message.includes(ws)) msg = `the error does not name the folder: ${thrown.message}`;
  else if (calls !== 4) msg = `the removal was called ${calls} times, not 4`;
} finally {
  rmSync(own, { recursive: true, force: true });
}
if (msg) { console.log(`FAIL: ${msg}`); process.exit(1); }
console.log("PASS: a folder that is still there after the last try is an ENOTEMPTY error that names it");
