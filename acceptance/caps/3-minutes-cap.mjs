// The minutes cap: from the author time of the plan commit to now. Past it, a result that is not pass is capped, exit 3, with the line
// "capped: minutes <used> of <cap>". The default is 120; a LOCK.json with no caps (from before) gets the defaults.
import { ago, fail, lockSprint, withRepo } from "./repo.mjs";

const capped = (r, name, cap, low, high) => {
  const v = r.onus(["verify", name]);
  const m = new RegExp(`^(?:- )?capped: minutes (\\d+) of ${cap}$`, "m").exec(v.out);
  if (v.code !== 3 || !new RegExp(`^## onus verify ${name}: capped`, "m").test(v.out) || !m || +m[1] < low || +m[1] > high) fail(`verify ${name}: exit ${v.code}, expected capped with "minutes ${low}..${high} of ${cap}"\n${v.out}${v.err}`);
  const b = r.get(`acceptance/${name}/BLOCKED.md`) ?? fail(`no BLOCKED.md for ${name}`);
  if (!/^criterion: the cap minutes$/m.test(b) || !new RegExp(`^tried: 1 runs, (\\d+) minutes$`, "m").test(b)) fail(`BLOCKED.md of ${name}:\n${b}`);
};
const fails = (r, name) => { const v = r.onus(["verify", name]); if (v.code !== 1) fail(`verify ${name}: exit ${v.code}, expected fail before the cap\n${v.out}${v.err}`); };

withRepo("onus/m1", (r) => {
  lockSprint(r, "m1", ["--max-minutes", "37"]);
  r.commit("plan: m1", ago(53));
  capped(r, "m1", 37, 52, 54);
});
withRepo("onus/m2", (r) => {
  lockSprint(r, "m2", ["--max-minutes", "200"]);
  r.commit("plan: m2", ago(150));
  fails(r, "m2");
});
withRepo("onus/m3", (r) => {
  lockSprint(r, "m3");
  r.commit("plan: m3", ago(100));
  fails(r, "m3");
});
withRepo("onus/m4", (r) => {
  lockSprint(r, "m4");
  r.commit("plan: m4", ago(131));
  capped(r, "m4", 120, 130, 132);
});
withRepo("onus/m5", (r) => {
  lockSprint(r, "m5");
  const path = "acceptance/m5/LOCK.json", l = JSON.parse(r.get(path));
  delete l.caps;
  r.put(path, `${JSON.stringify(l, null, 2)}\n`);
  r.commit("plan: m5, a lock from before the caps", ago(127));
  capped(r, "m5", 120, 126, 128);
});

console.log("verify counts the minutes from the author time of the plan commit, and past --max-minutes (default 120, also for a lock with no caps) a result that is not pass is capped.");
