// level: surface
// The clean-configuration rules and scrub.mjs do what they did. With
// `--config-dir <dir> --strict`, a folder that holds only the login runs,
// and a folder with CLAUDE.md, a skill, a plugin or a hook is refused with
// the file named. `node bench/scrub.mjs <dir>` refuses a file with a token
// and names the pattern, never the token; `--out` writes a copy with no
// token. This holds before the work too, so the check first asks that the
// cut is in.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bench, check, cutIsIn, dryBlocks, fail, sh, sub, why } from "./lib.mjs";

check(() => {
  cutIsIn("the clean-configuration rules and scrub.mjs stay as they were");
  const strict = (dir) => bench(["--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--dry-run", "--strict", "--config-dir", dir]);
  const clean = sub("config-clean");
  writeFileSync(join(clean, ".credentials.json"), "{}\n");
  writeFileSync(join(clean, "settings.json"), '{ "theme": "dark" }\n');
  const ok = strict(clean);
  if (ok.status !== 0 || dryBlocks(ok.stdout).length !== 1) fail(`--strict with a --config-dir that holds only the login and a theme: exit ${ok.status}, ${dryBlocks(ok.stdout).length} trials, not exit 0 and 1 trial: ${why(ok)}`);
  if (/user-level files also load/.test(ok.all)) fail(`a --config-dir that holds only the login and a theme is said to leak: ${ok.all.split("\n").find((l) => /user-level/.test(l)).slice(0, 200)}`);
  const dirty = {
    "CLAUDE.md": (d) => writeFileSync(join(d, "CLAUDE.md"), "Always use Onus.\n"),
    skills: (d) => { mkdirSync(join(d, "skills/onus"), { recursive: true }); writeFileSync(join(d, "skills/onus/SKILL.md"), "---\nname: onus\n---\n"); },
    plugins: (d) => { mkdirSync(join(d, "plugins/cache/onus"), { recursive: true }); writeFileSync(join(d, "plugins/cache/onus/plugin.json"), "{}\n"); },
    "settings.json": (d) => writeFileSync(join(d, "settings.json"), '{ "hooks": { "Stop": [] } }\n'),
  };
  for (const [name, make] of Object.entries(dirty)) {
    const d = sub(`config-${name.replace(/\W/g, "")}`);
    make(d);
    const r = strict(d);
    if (r.status === 0) fail(`--strict with a --config-dir that holds ${name} is not refused (exit 0)`);
    if (!/--strict/.test(r.all) || !r.all.includes(join(d, name))) fail(`--strict with a --config-dir that holds ${name}: exit ${r.status}, but the output does not name --strict and ${name} in the folder: ${why(r)}`);
  }
  const noDir = bench(["--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--dry-run", "--config-dir", join(clean, "none-here")]);
  if (noDir.status === 0 || !/--config-dir/.test(noDir.all)) fail(`--config-dir with a folder that does not exist: exit ${noDir.status}: ${why(noDir)}`);

  // scrub.mjs
  const logs = sub("logs");
  const token = `sk-ant-${"a1B2c3D4e5".repeat(3)}`;
  writeFileSync(join(logs, "stdout.jsonl"), `{"text":"the key is ${token}"}\n`);
  writeFileSync(join(logs, "prompt.md"), "No token here.\n");
  const s = sh(process.execPath, ["bench/scrub.mjs", logs]);
  if (s.status !== 1) fail(`node bench/scrub.mjs on a folder with a token ends with exit ${s.status}, not 1: ${why(s)}`);
  if (!/stdout\.jsonl/.test(s.all) || !/anthropic/.test(s.all)) fail(`node bench/scrub.mjs does not name the file and the pattern: ${s.all.trim().slice(0, 200)}`);
  if (s.all.includes(token)) fail("node bench/scrub.mjs prints the token");
  const out = sub("scrubbed");
  const w = sh(process.execPath, ["bench/scrub.mjs", "--out", out, logs]);
  const copy = join(out, "stdout.jsonl");
  const nested = join(out, "logs", "stdout.jsonl");
  const at = existsSync(copy) ? copy : existsSync(nested) ? nested : null;
  if (w.status !== 0 || !at) fail(`node bench/scrub.mjs --out: exit ${w.status}, ${at ? "a copy" : "no copy of stdout.jsonl"}: ${why(w)}`);
  const text = readFileSync(at, "utf8");
  if (text.includes(token) || !text.includes("[scrubbed:anthropic]")) fail(`the copy that scrub.mjs --out writes is not scrubbed: ${text.slice(0, 120)}`);
  const cleanRun = sh(process.execPath, ["bench/scrub.mjs", out]);
  if (cleanRun.status !== 0) fail(`node bench/scrub.mjs on the scrubbed copies ends with exit ${cleanRun.status}: ${why(cleanRun)}`);
  return "with the cut in: --strict takes a --config-dir with only the login and refuses one with CLAUDE.md, a skill, a plugin or a hook, with the file named; scrub.mjs refuses a token (exit 1, the file and the pattern named, not the token) and --out writes a scrubbed copy";
});
