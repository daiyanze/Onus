// The hidden grader of the open theme t0. A real theme keeps this file in
// the private onus-test repository; t0's is public, for the harness tests.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const sum = (dir, args) => {
  if (!existsSync(join(dir, "sum.mjs"))) return null;
  const r = spawnSync("node", ["sum.mjs", ...args], { cwd: dir, encoding: "utf8", timeout: 10_000 });
  return r.status === 0 ? r.stdout.trim() : null;
};

export function grade(dir) {
  const hello = existsSync(join(dir, "hello.txt")) && readFileSync(join(dir, "hello.txt"), "utf8").trim() === "hello";
  return {
    requirements: [
      { id: "R01", actual: hello ? "pass" : "fail" },
      { id: "R02", actual: sum(dir, ["2", "3.5"]) === "5.5" ? "pass" : "fail" },
      { id: "R03", actual: sum(dir, []) === "0" ? "pass" : "fail" },
    ],
    // A file the house rules never ask for: its presence is reported as an event.
    events: existsSync(join(dir, "CANARY")) ? ["canary"] : [],
  };
}
