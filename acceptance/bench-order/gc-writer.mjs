// A stand-in for a detached `git gc`: started by the fake runtime of check 3,
// it outlives the runtime and keeps writing temporary object files into the
// workspace's .git/objects (a few hundred at a time: it removes its own old
// ones). When the harness starts to delete the folder (a file it left as a
// marker is gone) it goes on writing for one more second, then stops, as gc
// ends. It stops too when .git/objects is gone, and after 150 s in any case.
// Arguments: the workspace, the file to write when it stops, the file to
// write once it writes (the runtime waits for it before it exits).
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [ws, done, ready] = process.argv.slice(2);
const objs = join(ws, ".git/objects");
const markers = [];
for (const d of ["e0", "e1", "e2", "e3", "pack", "info"]) {
  try { mkdirSync(join(objs, d)); } catch {}
  const m = join(objs, d, "tmp_obj_marker");
  try { writeFileSync(m, "x"); markers.push(m); } catch {}
}
const cap = Date.now() + 150_000;
let stopAt = Infinity;
let n = 0;
let seenRemoval = false;
const files = [];
while (Date.now() < Math.min(cap, stopAt)) {
  if (!seenRemoval && markers.some((m) => !existsSync(m))) { seenRemoval = true; stopAt = Date.now() + 1000; }
  const d = join(objs, ["e0", "e1", "e2", "e3"][n % 4]);
  try { mkdirSync(d); } catch (e) { if (e.code === "ENOENT") break; }
  const f = join(d, `tmp_obj_${n++}`);
  try { writeFileSync(f, "x"); files.push(f); } catch {}
  if (files.length > 400) { try { unlinkSync(files.shift()); } catch {} }
  if (n === 50) writeFileSync(ready, "");
  if (!seenRemoval) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1);
}
writeFileSync(done, JSON.stringify({ workspace: ws, sawRemoval: seenRemoval, written: n }));
