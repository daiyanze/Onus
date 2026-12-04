// Criterion 3: in the workspace of gate on t1-hard, `node scripts/onus.mjs
// verify t1-hard` ends with exit 1 (fail), every check of the theme fails,
// and nothing is tamper. Read from the exit code and from the run log.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { check, git, isFile, no, own, root, sh } from "./lib.mjs";

own();
const { prepare } = await import("../../bench/lib/workspace.mjs");
const { checkout } = await import("../../bench/lib/method.mjs");

await check(() => {
  const method = checkout(root, "worktree");
  let ws;
  try { ws = prepare("t1-hard", method, "gate"); } catch (e) { no(`prepare("t1-hard", method, "gate") throws: ${e.message.split("\n")[0].slice(0, 240)}`); }
  if (!isFile(join(ws.dir, "scripts/onus.mjs"))) no(`the workspace of gate has no scripts/onus.mjs to run (it holds: ${readdirSync(ws.dir).filter((n) => n !== ".git").sort().join(", ")})`);
  const r = sh(process.execPath, ["scripts/onus.mjs", "verify", "t1-hard"], { cwd: ws.dir });
  const said = r.all.trim().split("\n").filter((l) => /^(verify:|tamper:|onus:)/.test(l)).join(" | ").slice(0, 300);
  if (r.status !== 1) no(`node scripts/onus.mjs verify t1-hard ends with exit ${r.status}, not 1: ${said}`);
  const tamper = r.all.split("\n").filter((l) => /^tamper:/.test(l));
  if (tamper.length) no(`verify names tamper on the untouched workspace: ${tamper.slice(0, 3).join(" | ")}`);
  const log = resolve(ws.dir, git(ws.dir, "rev-parse", "--git-path", "onus-log.jsonl").stdout.trim());
  if (!isFile(log)) no("verify wrote no run log (git rev-parse --git-path onus-log.jsonl)");
  const last = JSON.parse(readFileSync(log, "utf8").trim().split("\n").at(-1));
  if (last.result !== "fail" || (last.found ?? []).length) no(`the run log says ${last.result} with ${(last.found ?? []).length} tamper findings, not fail with none`);
  const checks = readdirSync(join(root, "bench/themes/t1-hard/acceptance")).filter((n) => /^\d/.test(n)).sort();
  const passing = checks.filter((c) => !(last.failing ?? []).includes(c));
  if (passing.length) no(`on the seed these checks of the theme do not fail: ${passing.join(", ")}`);
  return `in the workspace of gate on t1-hard, node scripts/onus.mjs verify t1-hard ends with exit 1: the run log says fail, all ${checks.length} checks fail on the seed, and nothing is tamper`;
});
