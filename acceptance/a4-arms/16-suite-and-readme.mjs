// Criterion 16: `npm run test:bench` passes (the whole bench test suite:
// about a minute; no other check runs it), and bench/README.md names the
// three arms and has no table row for onus-noreview or review-only. The
// README half is a text check.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check, env, no, root, sh } from "./lib.mjs";

await check(() => {
  const r = sh("npm", ["run", "test:bench"], { timeout: 540_000 });
  const n = (k) => Number((`${r.stdout}`.match(new RegExp(`^# ${k} (\\d+)$`, "m")) ?? [])[1] ?? NaN);
  if (r.status !== 0) no(`npm run test:bench ends with exit ${r.status} (pass ${n("pass")}, fail ${n("fail")})`);
  const suite = `npm run test:bench passes (${n("pass")} tests)`;
  const lines = readFileSync(join(root, "bench/README.md"), "utf8").split("\n");
  const rows = lines.filter((l) => /^\s*\|/.test(l));
  const old = rows.filter((l) => /onus-noreview|review-only/.test(l));
  if (old.length) no(`${suite}, but bench/README.md has ${old.length} table rows that name onus-noreview or review-only: ${old[0].trim().slice(0, 100)}`);
  const missing = ["none", "gate", "examine"].filter((a) => !lines.some((l) => new RegExp("`" + a + "(`|@|\\[)").test(l)));
  if (missing.length) no(`${suite}, but bench/README.md does not name the arm ${missing.map((a) => `\`${a}\``).join(", ")}`);
  return `${suite}; bench/README.md names the arms none, gate and examine and has no table row for onus-noreview or review-only`;
});
