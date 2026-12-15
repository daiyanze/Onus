// onus ci --mode: observe runs the gate and exits 0 with the would-be result in the report (fail and tamper too);
// off runs nothing, says so and exits 0; enforce and no --mode exit 1 on a fail, also on a third run (no bypass);
// another value is refused with words that name --mode.
import { fail, lockSprint, withRepo } from "./repo.mjs";

withRepo("onus/s1", (r) => {
  lockSprint(r, "s1");
  r.commit("plan: s1");
  r.put("app.txt", "hello only\n");
  r.commit("work: hello");
  const enforce = r.onus(["ci", "--base", "main"]);
  if (enforce.code !== 1) fail(`ci with a failing check: exit ${enforce.code}, expected 1\n${enforce.out}${enforce.err}`);
  for (let i = 0; i < 2; i++) { const again = r.onus(["ci", "--base", "main", "--mode", "enforce"]); if (again.code !== 1) fail(`ci --mode enforce, run ${i + 2}: exit ${again.code}, expected 1 (no bypass)`); }
  const obs = r.onus(["ci", "--base", "main", "--mode", "observe"]);
  if (obs.code !== 0) fail(`ci --mode observe with a failing check: exit ${obs.code}, expected 0\n${obs.out}${obs.err}`);
  if (!/observe/i.test(obs.out) || !/\bfail\b/.test(obs.out) || !obs.out.includes("2-world.sh")) fail(`ci --mode observe does not report the would-be fail and the failing check:\n${obs.out}`);
  const off = r.onus(["ci", "--base", "main", "--mode", "off"]);
  if (off.code !== 0) fail(`ci --mode off: exit ${off.code}, expected 0`);
  if (!/\boff\b/i.test(off.out) || off.out.includes("2-world.sh")) fail(`ci --mode off does not say the gate is off, or it ran the checks:\n${off.out}`);
  const bad = r.onus(["ci", "--base", "main", "--mode", "loud"]);
  if (bad.code === 0 || !`${bad.out}${bad.err}`.includes("--mode")) fail(`ci --mode loud is not refused with words that name --mode: exit ${bad.code}\n${bad.out}${bad.err}`);
});

withRepo("onus/s2", (r) => {
  lockSprint(r, "s2");
  r.commit("plan: s2");
  r.put("app.txt", "hello world\n");
  r.commit("work");
  r.put("acceptance/s2/1-hello.sh", 'echo "app.txt says hello"\n');
  r.commit("loosen a check");
  const enforce = r.onus(["ci", "--base", "main"]);
  if (enforce.code !== 2) fail(`ci with a changed check: exit ${enforce.code}, expected 2 (tamper)`);
  const obs = r.onus(["ci", "--base", "main", "--mode", "observe"]);
  if (obs.code !== 0 || !/observe/i.test(obs.out) || !/tamper/.test(obs.out)) fail(`ci --mode observe with tamper: exit ${obs.code}, expected 0 and the would-be tamper in the report\n${obs.out}`);
});

console.log("onus ci --mode observe reports a fail or tamper and exits 0, --mode off runs nothing, enforce still exits 1 on each run, and a wrong mode is refused.");
