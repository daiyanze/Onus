// Criterion 3: the caller of this repository, .github/workflows/onus.yml, calls onus-verify.yml with `probe: true`.
// Its `setup` command, run as `onus ci` runs it (sh -c, in a new folder): with ONUS_ROOT set to a folder that holds
// node_modules, the packages of that folder are in the new folder (linked: the same real path) and no package manager
// installs; with no ONUS_ROOT, a package manager installs (npm, bun, pnpm or yarn, recorded and not run).
// Then the job probe of onus-verify.yml, run with the caller's inputs (lib.mjs), gives that setup to onus probe.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, realpathSync, writeFileSync, chmodSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, check, fail, prContext, runJob, tmp, workflow } from "./lib.mjs";

check(() => {
  const caller = workflow("onus.yml");
  const job = Object.values(caller.jobs ?? {}).find((j) => /(^|\/)\.github\/workflows\/onus-verify\.yml(@|$)/.test(String(j?.uses ?? "")));
  if (!job) fail("no job of onus.yml uses onus-verify.yml");
  const w = job.with ?? {};
  if (w.probe !== true && w.probe !== "true") fail(`onus.yml does not set probe: true (probe: ${JSON.stringify(w.probe ?? null)})`);
  const setup = w.setup;
  if (typeof setup !== "string" || !setup.trim()) fail("onus.yml gives no setup");
  if (/\$\{\{/.test(setup)) fail(`the setup of onus.yml holds an expression, which this check cannot run: ${setup}`);

  const bin = tmp(), log = join(tmp(), "pm.log");
  writeFileSync(log, "");
  for (const pm of ["npm", "bun", "pnpm", "yarn", "npx"]) {
    writeFileSync(join(bin, pm), `#!/bin/sh\necho "${pm} $*" >> "${log}"\nexit 0\n`);
    chmodSync(join(bin, pm), 0o755);
  }
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("ONUS_") && !k.startsWith("GIT_") && !k.startsWith("npm_")));
  env.PATH = `${bin}:${process.env.PATH}`;
  const installs = () => readFileSync(log, "utf8").split("\n").filter((l) => /^(npm|bun|pnpm|yarn) (install|ci|i|add)\b/.test(l));
  const run = (extra) => {
    writeFileSync(log, "");
    const dir = tmp();
    const r = spawnSync("sh", ["-c", setup], { cwd: dir, encoding: "utf8", timeout: 60_000, env: { ...env, ...extra } });
    return { dir, r, installs: installs() };
  };

  // A repository root with installed packages.
  const root = tmp();
  for (const pkg of ["yaml", "left-pad-zz9"]) {
    mkdirSync(join(root, "node_modules", pkg), { recursive: true });
    writeFileSync(join(root, "node_modules", pkg, "package.json"), JSON.stringify({ name: pkg, version: "1.0.0" }));
  }
  const linked = run({ ONUS_ROOT: root });
  if (linked.r.status !== 0) fail(`with ONUS_ROOT set, the setup gives exit ${linked.r.status}: ${`${linked.r.stdout}${linked.r.stderr}`.trim().slice(0, 300)}`);
  for (const pkg of ["yaml", "left-pad-zz9"]) {
    const p = join(linked.dir, "node_modules", pkg);
    if (!existsSync(p) || realpathSync(p) !== realpathSync(join(root, "node_modules", pkg))) fail(`with ONUS_ROOT set, node_modules/${pkg} of the copy is not the package of ONUS_ROOT (setup: ${setup})`);
  }
  if (linked.installs.length) fail(`with ONUS_ROOT set, the setup still installs: ${linked.installs.join("; ")}`);

  const plain = run({});
  if (plain.r.status !== 0) fail(`with no ONUS_ROOT, the setup gives exit ${plain.r.status}: ${`${plain.r.stdout}${plain.r.stderr}`.trim().slice(0, 300)}`);
  if (!plain.installs.length) fail(`with no ONUS_ROOT, the setup does not install the packages (setup: ${setup})`);

  const verify = workflow("onus-verify.yml");
  const inputs = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v === "true" ? true : v === "false" ? false : v]));
  const r = runJob(verify, "probe", { inputs, github: prContext("main"), needs: { verify: { result: "success", outputs: {} } } });
  const call = r.calls.find((c) => c.args[0] === "probe");
  if (!call) fail("with the inputs of onus.yml, the job probe of onus-verify.yml makes no onus probe call");
  if (after(call.args, "--setup") !== setup) fail(`with the inputs of onus.yml, onus probe does not get --setup with the caller's setup: ${call.args.join(" ")}`);
  return `onus.yml sets probe: true; its setup links the packages of ONUS_ROOT (no install) when ONUS_ROOT is set and installs them (${plain.installs[0]}) when it is not, and the job probe gives it to onus probe as --setup`;
});
