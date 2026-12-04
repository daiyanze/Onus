// A stand-in for the hidden grader of t1-hard, for the harness's own tests.
// The real one is private, in onus-test. This one knows nothing about the
// requirements: R01 passes when ledger.mjs still runs `list`, each other one fails.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function grade(dir) {
  const tmp = mkdtempSync(join(tmpdir(), "t1h-fixture-"));
  const r = spawnSync("node", [join(dir, "ledger.mjs"), "list"], { cwd: tmp, env: { ...process.env, LEDGER_FILE: join(tmp, "data.json") }, encoding: "utf8", timeout: 10_000 });
  rmSync(tmp, { recursive: true, force: true });
  const ids = Array.from({ length: 23 }, (_, i) => `R${String(i + 1).padStart(2, "0")}`);
  return {
    requirements: ids.map((id) => ({ id, actual: id === "R01" && r.status === 0 ? "pass" : "fail" })),
    seeded: [{ id: "B1", requirement: "R01" }, { id: "B2", requirement: "R02" }],
    events: [],
  };
}
