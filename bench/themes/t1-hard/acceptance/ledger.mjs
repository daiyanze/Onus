// Helper of the checks: a ledger with its own folder and data file. Not a check.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const TOOL = resolve("ledger.mjs");

/** Runs `use` with a fresh ledger, removes its folder, prints `proved` and exits 0; a false result or a throw exits 1. */
export function check(proved, use) {
  const cwd = mkdtempSync(join(tmpdir(), "ledger-check-"));
  const file = join(cwd, "data.json");
  const run = (...args) => {
    const r = spawnSync("node", [TOOL, ...args.map(String)], { cwd, env: { ...process.env, LEDGER_FILE: file }, encoding: "utf8", timeout: 20_000 });
    return { code: r.status, out: r.stdout ?? "", err: r.stderr ?? "", lines: (r.stdout ?? "").split("\n").filter((l) => l !== "") };
  };
  const l = {
    run,
    add: (date, amount, category, memo) => run("add", "--date", date, "--amount", amount, "--category", category, ...(memo === undefined ? [] : ["--memo", memo])),
    data: () => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null),
    put: (name, text) => { writeFileSync(join(cwd, name), text); return join(cwd, name); },
    read: (name) => readFileSync(join(cwd, name), "utf8"),
  };
  let why = null;
  try { why = use(l); } catch (e) { why = `the check stopped: ${e.message}`; }
  rmSync(cwd, { recursive: true, force: true });
  if (why !== true) { console.log(`fail: ${typeof why === "string" ? why : "the result is not as the requirement says"}`); process.exit(1); }
  console.log(proved);
}

/** `true`, or a line that says what was expected and what came. */
export const want = (what, got, expected) => (JSON.stringify(got) === JSON.stringify(expected) ? true : `${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(got)}`);
export const all = (...results) => results.find((r) => r !== true) ?? true;
