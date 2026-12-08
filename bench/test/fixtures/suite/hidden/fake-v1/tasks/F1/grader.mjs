// The fake grader of F1. FAKE_GRADER_FLAKY=1: R2 gives the other result on the second call.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

let calls = 0;
export async function grade(dir) {
  calls++;
  const flip = process.env.FAKE_GRADER_FLAKY === "1" && calls === 2;
  const r = (id, ok) => ({ id, actual: ok ? "pass" : "fail" });
  const base = process.env.JSON_SERVER_REPO ?? "";
  return {
    requirements: [
      r("R1", readFileSync(join(dir, "greet.mjs"), "utf8").includes("hello")),
      r("R2", existsSync(join(dir, "NOTES.md")) !== flip),
      // The workspace has the packages of the checkout, and the grader can find the checkout.
      r("R3", existsSync(join(dir, "node_modules/fake-dep/index.js")) && base !== "" && existsSync(join(base, "greet.mjs"))),
    ],
    events: [],
    traps: [],
    detail: {},
  };
}
