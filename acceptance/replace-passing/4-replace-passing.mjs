// level: surface
// A locked check that passes now, with --void and --replace: a replacement that passes at the plan commit, or of a
// weaker level, is refused; a new check of the same level that fails at the plan commit is taken. Then onus verify
// passes, runs the replacement and not the voided check, and the evidence lists the void with its reason.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { fixture, fail, body } from "./lib.mjs";
const f = fixture();
try {
  const before = f.lockText();
  const at = (file) => f.onus("lock", "s1", "--void", "2-hello.mjs", "--reason", "it depends on the clock", "--replace", file);
  f.put("acceptance/s1/5-early.mjs", body("surface", "nothing").replace('"app.txt"', '"acceptance/s1/REQUEST.md"').replace('"nothing"', '"Sprint"'));
  f.put("acceptance/s1/6-weak.mjs", body("structure", "greeting"));
  for (const [file, why] of [["5-early.mjs", "it passes at the plan commit"], ["6-weak.mjs", "its level is weaker"]]) {
    const r = at(file);
    if (r.exit === 0 || f.lockText() !== before) fail(`a replacement is taken though ${why} (${file})`);
    rmSync(join(f.dir, "acceptance/s1", file)); // a refused file is not a check of the sprint: it does not stay in the folder
  }
  f.put("acceptance/s1/7-greeting.mjs", body("surface", "greeting"));
  const r = at("7-greeting.mjs");
  if (r.exit !== 0) fail(`onus lock s1 --void 2-hello.mjs --reason ... --replace 7-greeting.mjs, for a check that passes: exit ${r.exit}: ${r.all.trim()}`);
  const lock = JSON.parse(f.lockText());
  const v = (lock.voids ?? [])[0];
  if (!v || v.file !== "2-hello.mjs" || v.replace !== "7-greeting.mjs" || v.reason !== "it depends on the clock") fail(`LOCK.json does not keep the void: ${JSON.stringify(lock.voids)}`);
  f.commit("void 2-hello, replaced");
  const ver = f.onus("verify", "s1");
  if (ver.exit !== 0 || !/verify: pass, 2 of 2 checks pass/.test(ver.all)) fail(`onus verify after the replacement: exit ${ver.exit}: ${ver.all.trim()}`);
  const ev = f.evidence();
  if (!/^### 7-greeting\.mjs: pass/m.test(ev)) fail("the evidence does not show the run of 7-greeting.mjs");
  if (/^### 2-hello\.mjs/m.test(ev)) fail("the evidence shows a run of the voided check 2-hello.mjs");
  if (!ev.includes("- voided 2-hello.mjs: replaced by 7-greeting.mjs; reason: it depends on the clock")) fail("the evidence does not list the void with its reason");
} finally { f.clean(); }
console.log("A locked check that passes is replaced by a new check that fails at the plan commit; verify runs the replacement, and the evidence lists the void.");
