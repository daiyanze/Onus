// Gate memory: for each run that is not tamper, `onus ci --memory` also writes
// an empty file `<memory>/<sprint>.<id>`, where `<id>` is the git blob id of the
// lock at the head. The file `<memory>/<sprint>` stays as it is. A tamper run
// writes no such file.
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { BYE, check, fail, fixture, LOCK, memoryFiles, prove, tmp, wantCi, worked } from "./lib.mjs";

check(() => {
  const f = worked();
  const memory = tmp();
  const note = join(memory, "s1");
  const has = (id, what) => {
    const path = join(memory, `s1.${id}`);
    let size;
    try { size = statSync(path).size; } catch { fail(`${what}: the memory has no file s1.<blob id of the lock at the head> (${memoryFiles(memory).join(", ") || "empty"})`); }
    if (size !== 0) fail(`${what}: s1.${id} is not empty`);
  };

  // A run that fails (no evidence yet) is not tamper: it writes the file too.
  wantCi(f.ci("work", "--base", "main", "--memory", memory), 1, "fail", "the run with no evidence");
  const first = readFileSync(note, "utf8");
  if (first.trim() !== f.git("rev-parse", `HEAD:${LOCK}`)) fixture("the memory file s1 does not hold the id of the first lock");
  has(f.blob(), "after a run that fails");

  prove(f);
  wantCi(f.ci("work", "--base", "main", "--memory", memory), 0, "pass", "the good run");
  has(f.blob(), "after the good run");
  if (readFileSync(note, "utf8") !== first) fail("the memory file s1 changed after the good run");

  // After `onus lock --add`, the head has another lock: its id is written, s1 stays.
  f.git("checkout", "-q", "-b", "more");
  f.put("acceptance/s1/2-bye.sh", BYE);
  const add = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (add.code !== 0) fixture(`onus lock s1 --add 2-bye.sh gave exit ${add.code}: ${add.short}`);
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello bye\n");
  f.commit("more work");
  prove(f);
  wantCi(f.ci("more", "--base", "main", "--memory", memory), 0, "pass", "the good run after onus lock --add");
  has(f.blob(), "after the good run after onus lock --add");
  if (readFileSync(note, "utf8") !== first) fail("the memory file s1 changed after onus lock --add");

  // A tamper run (the request in the lock changed) writes no file for its lock.
  f.git("checkout", "-q", "-b", "bad");
  const lock = JSON.parse(f.read(LOCK));
  f.put(LOCK, `${JSON.stringify({ ...lock, request: "Sprint s1, weaker." }, null, 2)}\n`);
  f.commit("lock: another request");
  wantCi(f.ci("bad", "--base", "main", "--memory", memory), 2, "tamper", "the run with another request in the lock");
  if (memoryFiles(memory).includes(`s1.${f.blob()}`)) fail("a tamper run wrote s1.<id> for its lock");
  if (readFileSync(note, "utf8") !== first) fail("the memory file s1 changed after a tamper run");

  return "onus ci --memory writes an empty s1.<blob id of the lock at the head> after each run that is not tamper (fail, pass, pass after lock --add), none after a tamper run, and s1 stays as before";
});
