// The removal of a folder that another process may still write into, such as
// a workspace whose detached `git gc` (auto gc) still adds files to
// `.git/objects`: `rmSync` then fails with ENOTEMPTY when a file appears in a
// folder after it was emptied and before `rmdir`. Its own `maxRetries` does
// not help (it only calls rmdir again), so the whole removal is tried again.
// On Node 24 `rmSync` with `force` can also return with no error and leave
// the folder, when the writer deletes one of its files during the removal:
// a folder that is still there after the removal is tried again too.
import { existsSync, rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

/** The error codes of a folder that something still writes into or holds open. */
const BUSY = new Set(["ENOTEMPTY", "EBUSY", "EPERM", "EEXIST"]);

/**
 * Removes `dir` and all it holds; on ENOTEMPTY (or EBUSY, EPERM) it waits
 * `waitMs` and removes again, `tries` times in all. It resolves to the number
 * of tries it took, and throws the last error when every try failed; any
 * other error it throws at once. A removal that returns and leaves the folder
 * counts as ENOTEMPTY. `rm` is the removal (rmSync); a test passes
 * its own to decide which tries fail.
 */
export async function removeDir(dir, { tries = 40, waitMs = 250, rm = rmSync } = {}) {
  for (let i = 1; ; i++) {
    try {
      rm(dir, { recursive: true, force: true });
      if (!existsSync(dir)) return i;
      throw Object.assign(new Error(`ENOTEMPTY: ${dir} is still there after the removal returned`), { code: "ENOTEMPTY" });
    } catch (e) {
      if (!BUSY.has(e.code) || i >= tries) throw e;
      await sleep(waitMs);
    }
  }
}
