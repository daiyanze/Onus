// onus ci --base and onus verify --base with a ref that does not exist say that the ref is not found and how to fetch it
// (git fetch), not "no common commit", and do not pass. A base that exists still works.
import { fail, lockSprint, withRepo } from "./repo.mjs";

withRepo((r) => {
  r.git("remote", "add", "origin", r.root);
  r.git("checkout", "-q", "-b", "onus/s3");
  lockSprint(r, "s3", "fig");
  r.commit("plan: s3");
  r.put("app.txt", "fig\n");
  r.commit("work");
  for (const ref of ["origin/sprint/zq7", "zq7-nowhere"]) for (const args of [["ci", "--base", ref], ["verify", "s3", "--base", ref]]) {
    const c = r.onus(...args);
    if (c.code === 0 || !/not found/i.test(c.out) || !c.out.includes(ref) || !/git fetch/.test(c.out) || /no common commit/i.test(c.out)) fail(`onus ${args.join(" ")}: exit ${c.code}; expected a fault that ${ref} is not found, with git fetch\n${c.out}`);
  }
  const c = r.onus("ci", "--base", "main");
  if (c.code !== 0) fail(`onus ci --base main: exit ${c.code}, expected 0\n${c.out}`);
});
console.log("onus ci and onus verify with a base ref that does not exist say that it is not found and how to fetch it.");
