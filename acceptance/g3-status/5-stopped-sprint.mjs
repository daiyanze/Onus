// Real surface: a fixture sprint stopped after the lock of its second request: r1 merged into sprint/s1, r2 has
// only its plan commit. Also b1, a branch from main, locked with a BLOCKED.md. On sprint/s1, `onus status` gives
// r2 as "locked" and its last line (the next action) names r2. `onus status --all` gives one line for each locked
// sprint (r1, r2, b1), and the line of b1 gives the reason of its BLOCKED.md.
import { BLOCKED, check, fail, namesReq, outLines, sprintRepo, statesOf } from "./lib.mjs";

check(() => {
  const f = sprintRepo({ old: false, r2: "locked", r3: false, r4: false });
  const s = f.run("status");
  let show = `\n${s.all}`;
  if (s.code !== 0) fail(`onus status gave exit ${s.code}, wanted 0${show}`);
  const out = outLines(s);
  if (out.length < 3) fail(`onus status printed ${out.length} lines; wanted r1, r2, then the next action${show}`);
  const r2 = out.slice(0, -1).filter((l) => namesReq(l, "r2"));
  if (r2.length !== 1 || statesOf(r2[0]).join() !== "locked") fail(`onus status does not give one line with r2 "locked"${show}`);
  const next = out.at(-1);
  if (!namesReq(next, "r2")) fail(`the next action does not name r2: ${next}${show}`);
  const a = f.run("status", "--all");
  show = `\n${a.all}`;
  if (a.code !== 0) fail(`onus status --all gave exit ${a.code}, wanted 0${show}`);
  const all = outLines(a);
  for (const n of ["r1", "r2", "b1"]) if (all.filter((l) => namesReq(l, n)).length !== 1) fail(`onus status --all does not give one line for ${n}${show}`);
  const b1 = all.find((l) => namesReq(l, "b1"));
  if (!b1.includes(BLOCKED.missing) && !b1.includes(BLOCKED.criterion)) fail(`the line of b1 does not give the reason of its BLOCKED.md: ${b1}${show}`);
  return `stopped after the lock of r2: onus status gives r2 locked and the next action "${next.trim()}"; --all gives r1, r2, b1 with the BLOCKED.md reason`;
});
