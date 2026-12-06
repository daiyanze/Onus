// Structure and real surface: the new file scripts/onus-probe.mjs exists, the core uses it,
// scripts/onus.mjs has 360 lines at most, and the plugin that `npm run plugin` builds holds
// the file and runs `onus ci --setup` from the plugin alone.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, fixture, honest, logLines, tmp, wantCi } from "./lib.mjs";

check(() => {
  const probe = join(ROOT, "scripts", "onus-probe.mjs");
  if (!existsSync(probe)) fail("no file scripts/onus-probe.mjs");
  const importers = ["onus.mjs", "onus-more.mjs"].filter((f) => /\bimport\b[^;]*?["']\.\/onus-probe\.mjs["']/.test(readFileSync(join(ROOT, "scripts", f), "utf8")));
  if (!importers.length) fail("neither scripts/onus.mjs nor scripts/onus-more.mjs imports ./onus-probe.mjs");
  const count = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").trimEnd().split("\n").length;
  if (count > 360) fail(`scripts/onus.mjs has ${count} lines, more than 360`);
  const script = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts?.plugin;
  if (!script) fail("package.json has no plugin script");
  // Build the plugin in a copy of the files it names, so nothing is left in the repository.
  const build = tmp();
  const named = script.split(/\s+/).filter((w) => !w.startsWith("-") && !w.startsWith("'") && existsSync(join(ROOT, w)));
  for (const p of named) cpSync(join(ROOT, p), join(build, p), { recursive: true });
  const z = spawnSync("sh", ["-c", script], { cwd: build, encoding: "utf8" });
  if (z.status !== 0) fixture(`the plugin script gave exit ${z.status}: ${z.stderr}`);
  const out = tmp();
  const u = spawnSync("unzip", ["-q", join(build, "onus.plugin"), "-d", out], { encoding: "utf8" });
  if (u.status !== 0) fixture(`unzip gave exit ${u.status}: ${u.stderr}`);
  if (!existsSync(join(out, "scripts", "onus-probe.mjs"))) fail("the plugin built by `npm run plugin` has no scripts/onus-probe.mjs");
  // The plugin alone runs the gate with a setup.
  const f = honest({ cli: join(out, "scripts", "onus.mjs") });
  const log = join(tmp(), "log");
  const r = f.ci({ N2_SETUP_LOG: log }, "--setup", 'echo ran >> "$N2_SETUP_LOG"');
  wantCi(r, 0, "pass", "onus ci --setup from the built plugin");
  if (!logLines(log).length) fail("onus ci --setup from the built plugin did not run the setup");
  return `scripts/onus-probe.mjs exists and ${importers.join(", ")} imports it; onus.mjs has ${count} lines (360 at most); the built plugin holds it and runs onus ci --setup`;
});
