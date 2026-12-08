// level: surface
// Criterion 6, the retired check: acceptance/RETIRED.md has the line of acceptance/n2-gate/4-caller.mjs with the words
// "owner, chat, 2026-12-07", and the history step of check.yml, run here on that one check as CI runs it, skips it
// (it prints "SKIP acceptance/n2-gate/4-caller.mjs") and does not run it.
import { spawnSync } from "node:child_process";
import { check, fail, read, workflow } from "./lib.mjs";

const CHECK = "acceptance/n2-gate/4-caller.mjs";

check(() => {
  const lines = read("acceptance/RETIRED.md").split("\n").filter((l) => l.startsWith(`- ${CHECK}:`));
  if (lines.length !== 1) fail(`acceptance/RETIRED.md has ${lines.length} lines for ${CHECK}, not 1`);
  if (!lines[0].includes("owner, chat, 2026-12-07")) fail(`the line of ${CHECK} in acceptance/RETIRED.md does not hold "owner, chat, 2026-12-07": ${lines[0]}`);
  const step = Object.values(workflow("check.yml").jobs ?? {}).flatMap((j) => j.steps ?? []).find((s) => s.name === "Each locked check of each sprint still passes");
  if (!step) fail("check.yml has no history step");
  // The loop of the step, on this one check only: no git config, no other check runs.
  const loop = String(step.run).split("\n").filter((l) => !/^\s*git config/.test(l)).join("\n").replace("acceptance/*/[0-9]*", CHECK).replace(/node "\$f".*$/m, "echo RAN");
  const r = spawnSync("bash", ["-e", "-c", loop], { encoding: "utf8" });
  if (!r.stdout.includes(`SKIP ${CHECK}`) || r.stdout.includes("RAN")) fail(`the history step does not skip ${CHECK}: ${(r.stdout + r.stderr).trim()}`);
  return `acceptance/RETIRED.md retires ${CHECK} with "owner, chat, 2026-12-07", and the history step skips it`;
});
