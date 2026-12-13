// A plan commit that also holds .onus/<epic>.md (the status of the sprint) holds no work: verify passes. A plan commit
// that holds a file outside acceptance/ and .onus/ is still tamper, and names that file.
import { fail, lockSprint, withRepo } from "./repo.mjs";

for (const [extra, want] of [[[".onus/ep.md"], 0], [[".onus/ep.md", "notes.txt"], 2]]) withRepo((r) => {
  r.git("checkout", "-q", "-b", "onus/s2");
  lockSprint(r, "s2", "plum");
  for (const f of extra) r.put(f, "| s2 | locked |\n");
  r.commit("plan: s2");
  r.put("app.txt", "plum\n");
  r.commit("work");
  const v = r.onus("verify", "s2");
  const named = v.out.includes("the plan commit holds work: notes.txt"), plan = v.out.includes("holds work: .onus");
  if (v.code !== want || plan || named !== extra.includes("notes.txt")) fail(`verify s2 with ${extra.join(", ")} in the plan commit: exit ${v.code}, expected ${want}\n${v.out}`);
});
console.log("A plan commit with .onus/<epic>.md holds no work; with another file outside acceptance/ it is tamper.");
