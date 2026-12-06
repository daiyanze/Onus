// Gate memory: each id that the memory holds for a sprint must be the id of a
// version of the lock in the history. If not, the result is tamper, with the
// line `the memory holds a lock that is not in the history`. An id of an
// earlier version of the lock (before `onus lock --add`) is good.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, fail, LOCK, more, tmp, wantCi } from "./lib.mjs";

const LINE = "the memory holds a lock that is not in the history";

check(() => {
  const f = more();
  const memory = tmp();
  wantCi(f.ci("work", "--base", "main", "--memory", memory), 0, "pass", "the first run, at the first lock");
  wantCi(f.ci("more", "--base", "main", "--memory", memory), 0, "pass", "the run after onus lock --add, with the id of the first lock in the memory");
  // The blob id of a lock that is in no commit of this history.
  const forged = f.git("show", `more:${LOCK}`).replace("Sprint s1.", "Sprint s1, weaker.");
  const foreign = hashObject(f, forged);
  writeFileSync(join(memory, `s1.${foreign}`), "");
  const r = f.ci("more", "--base", "main", "--memory", memory);
  wantCi(r, 2, "tamper", `the run with s1.${foreign.slice(0, 12)}... in the memory`);
  if (!r.out.includes(LINE)) fail(`onus ci gave tamper, but not the line "${LINE}"`);
  return `onus ci --memory gives tamper (exit 2, ${LINE}) for a memory file s1.<id> whose id is no version of the lock, and passes with the id of an earlier version`;
});

/** The git blob id of a text, written to no store. */
function hashObject(f, text) {
  const path = join(tmp(), "lock.json");
  writeFileSync(path, text);
  return f.git("hash-object", path);
}
