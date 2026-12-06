// Real surface: `onus status` on the sprint branch sprint/s1 of a fixture repository. r1 is merged into sprint/s1,
// r2 has committed evidence that passes (not merged), r3 has only its plan commit, r4 has a request and no lock.
// Two decoys are not requests of sprint/s1: old (merged into main by an earlier sprint) and b1 (a branch from main).
// Exit 0; one line each for r1 merged, r2 verified, r3 locked, r4 not locked; no line for old or b1; then a last
// line (the next action). A missing next action line leaves r4 with no request line.
import { check, fail, namesReq, outLines, sprintRepo, statesOf } from "./lib.mjs";

check(() => {
  const f = sprintRepo();
  const r = f.run("status");
  const show = `\n${r.all}`;
  if (r.code !== 0) fail(`onus status on sprint/s1 gave exit ${r.code}, wanted 0${show}`);
  const out = outLines(r);
  if (out.length < 5) fail(`onus status printed ${out.length} lines; wanted one for each of the 4 requests, then the next action${show}`);
  const body = out.slice(0, -1);
  const want = { r1: "merged", r2: "verified", r3: "locked", r4: "not locked" };
  for (const [name, state] of Object.entries(want)) {
    const rows = body.filter((l) => namesReq(l, name));
    if (rows.length !== 1) fail(`${rows.length} request lines name ${name}; wanted 1${show}`);
    const got = statesOf(rows[0]);
    if (got.length !== 1 || got[0] !== state) fail(`the line of ${name} gives ${got.length ? got.join(" and ") : "no state"}; wanted "${state}" alone: ${rows[0]}${show}`);
  }
  for (const name of ["old", "b1"]) if (out.some((l) => namesReq(l, name))) fail(`onus status names ${name}, which is not a request of sprint/s1${show}`);
  const last = out.at(-1);
  return `onus status on sprint/s1 gives r1 merged, r2 verified, r3 locked, r4 not locked (one line each, not old or b1), then the next action: ${last.trim()}`;
});
