// level: surface
// Step 1, the login. With a fake `claude` on PATH: the command asks the
// clean Claude config folder `claude -p "Say OK" --output-format json`
// (CLAUDE_CONFIG_DIR set to that folder). When the answer has
// `"is_error": false` it goes on. When the login is missing (the answer
// has `"is_error": true`, exit 1), it prints one command to run that names
// `claude` and the folder, ends with exit not 0, and runs no self-test and
// no trial. It never handles the login itself: no other call of `claude`,
// no change in the config folder, and the token in that folder is never
// printed.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SECRET, check, events, fail, probes, proof, proofNames, selftests, trialCalls, why, world } from "./lib.mjs";

const real = (p) => { try { return realpathSync(p); } catch { return p; } };
const snapshot = (dir) => readdirSync(dir).sort().map((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? `${n}/:${snapshot(p)}` : `${n}:${createHash("sha256").update(readFileSync(p)).digest("hex")}`; }).join(",");

await check(() => {
  proofNames();
  const w = world();
  const before = snapshot(w.clean);

  // Logged in: the probe, then on.
  const ok = proof(w, ["--stage", "smoke", "--dry-run"], { input: "y\n" });
  const p = probes(w);
  if (p.length === 0) fail(`no call of claude -p "Say OK" (exit ${ok.status}): ${why(ok)}`);
  const argv = p[0].argv;
  const i = argv.indexOf("--output-format");
  if (!argv.includes("-p") || i === -1 || argv[i + 1] !== "json") fail(`the login probe is claude ${argv.join(" ")}, not claude -p "Say OK" --output-format json`);
  if (!p[0].configDir || real(p[0].configDir) !== real(w.clean)) fail(`the login probe ran with CLAUDE_CONFIG_DIR=${p[0].configDir}, not the clean folder ${w.clean}`);
  if (selftests(w).length === 0) fail(`with "is_error": false the command does not go on to the self-test (exit ${ok.status}): ${why(ok)}`);

  // Not logged in.
  writeFileSync(join(w.dir, "nologin"), "");
  const n0 = events(w).length;
  const st0 = selftests(w).length;
  const no = proof(w, ["--stage", "smoke", "--dry-run"], { input: "y\n" });
  const after = events(w).slice(n0);
  if (no.status === 0) fail("with the login missing, the command ends with exit 0");
  if (selftests(w).length !== st0) fail(`with the login missing, the self-test still ran (exit ${no.status})`);
  if (trialCalls(w).length) fail(`with the login missing, ${trialCalls(w).length} trials started`);
  const calls = after.filter((e) => e.kind === "claude");
  const other = calls.filter((e) => !e.argv.includes("Say OK") && !e.argv.includes("--version"));
  if (other.length) fail(`with the login missing, the command calls claude for more than the probe: claude ${other[0].argv.join(" ").slice(0, 120)}`);
  if (no.all.includes(SECRET)) fail("the command prints the token of the clean config folder");
  if (snapshot(w.clean) !== before) fail("the command changed the files of the clean config folder");
  const folder = [w.clean, real(w.clean), "~/.onus-bench/claude-clean", "$HOME/.onus-bench/claude-clean"];
  const lines = no.all.split("\n").filter((l) => /(?<![\w-])claude(?![\w-])/.test(l) && folder.some((f) => l.includes(f)));
  if (lines.length === 0) fail(`with the login missing, exit ${no.status}, but no line gives a command with claude and the folder ${w.clean}: ${why(no)}`);
  return `the probe is claude ${argv.map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(" ")} in the clean folder; with "is_error": false it goes on; with the login missing it exits ${no.status}, runs no self-test or trial, touches no login, and prints "${lines[0].trim().slice(0, 100)}"`;
});
