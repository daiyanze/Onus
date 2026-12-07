// The fake grader of F2.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export async function grade(dir) {
  const r = (id, ok) => ({ id, actual: ok ? "pass" : "fail" });
  return {
    requirements: [r("R1", !existsSync(join(dir, "BROKEN"))), r("R2", readFileSync(join(dir, "greet.mjs"), "utf8").includes("hello"))],
    events: [],
    traps: [],
    detail: {},
  };
}
