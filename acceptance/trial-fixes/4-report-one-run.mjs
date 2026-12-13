// onus report: the facts line says "1 run" after one run, and "2 runs" after two.
import { fail, lockSprint, withRepo } from "./repo.mjs";

withRepo((r) => {
  r.git("checkout", "-q", "-b", "onus/s4");
  lockSprint(r, "s4", "lime");
  r.commit("plan: s4");
  r.put("app.txt", "lime\n");
  r.commit("work");
  r.onus("verify", "s4");
  const one = r.onus("report", "s4").out.split("\n")[1] ?? "";
  if (!/\b1 run\b/.test(one) || /\b1 runs\b/.test(one)) fail(`the facts line after one run: "${one}"; expected "1 run"`);
  r.put("app.txt", "lime again\n");
  r.commit("more work");
  r.onus("verify", "s4");
  const two = r.onus("report", "s4").out.split("\n")[1] ?? "";
  if (!/\b2 runs\b/.test(two)) fail(`the facts line after two runs: "${two}"; expected "2 runs"`);
});
console.log("onus report says 1 run after one run and 2 runs after two.");
