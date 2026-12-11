// level: surface
// The void stays in the lock chain, and the voided check file stays locked. A fixture repository: check 1 is voided
// with the replacement 4-pages.mjs and the void is committed; onus verify passes (exit 0). The voided file is still in
// the lock with its hash of the plan commit. Then, each from that commit: a later lock version that removes the void,
// one that changes its reason, a change to the voided check file, and its deletion: onus verify gives tamper (exit 2).
import { check, checkBody, fail, holder, repo, sha, CHECKS } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/4-pages.mjs", checkBody("surface", "pages 25", "4-pages.mjs"));
  const reason = "26 was the old off-by-one";
  f.voids("1-pages.mjs", reason, "4-pages.mjs");
  f.voids("3-colour.mjs", "the request names no colour");
  f.commit("void: s1", "acceptance");
  const v = f.verify();
  if (v.code !== 0) fail(`after the voids, onus verify s1 must pass (exit 0), got ${v.code}: ${v.line}`);
  if (!JSON.stringify(f.lock()).includes(sha(CHECKS["1-pages.mjs"]))) fail("LOCK.json does not hold the voided file 1-pages.mjs with its hash");
  const at = f.git("rev-parse", "HEAD");
  const cases = {
    "a lock version that removes the void": () => {
      const lock = f.lock(), h = holder(lock, reason);
      if (!h || !h.parent) throw new Error("no void object");
      if (Array.isArray(h.parent)) h.parent.splice(Number(h.key), 1); else delete h.parent[h.key];
      f.put("acceptance/s1/LOCK.json", `${JSON.stringify(lock, null, 2)}\n`);
      f.commit("lock without the void", "acceptance");
    },
    "a lock version that changes the reason of the void": () => {
      f.put("acceptance/s1/LOCK.json", f.lockText().split(reason).join("another reason"));
      f.commit("lock with another reason", "acceptance");
    },
    "a change to the voided check file": () => {
      f.put("acceptance/s1/1-pages.mjs", `${CHECKS["1-pages.mjs"]}// changed after the void\n`);
      f.commit("change the voided check");
    },
    "the voided check file deleted": () => {
      f.git("rm", "-q", "acceptance/s1/1-pages.mjs");
      f.git("commit", "-q", "-m", "delete the voided check");
    },
  };
  for (const [name, change] of Object.entries(cases)) {
    f.git("reset", "-q", "--hard", at);
    f.git("clean", "-qfd");
    try { change(); } catch (e) { if (e.message === "no void object") fail(`${name}: LOCK.json holds no void with the reason`); throw e; }
    const r = f.verify();
    if (r.code !== 2) fail(`${name}: onus verify s1 must give tamper (exit 2), got ${r.code}: ${r.line}`);
  }
  return "A lock version that removes or changes a void, and a change to or deletion of a voided check file, is tamper.";
});
