// The gate workflow and its caller: the job probe is apart from the gate, and the caller's setup links or installs.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const wf = (name) => parse(readFileSync(join(ROOT, ".github", "workflows", name), "utf8"));
const needs = (job) => [job?.needs ?? []].flat();

test("onus-verify.yml: probe and blocks are off by default, and the job probe is not the gate", () => {
  const w = wf("onus-verify.yml");
  const inputs = w.on.workflow_call.inputs;
  for (const name of ["probe", "blocks"]) assert.deepEqual([inputs[name].type, inputs[name].default], ["boolean", false], name);
  assert.deepEqual(needs(w.jobs.probe), ["verify"]);
  assert.match(String(w.jobs.probe.if), /inputs\.probe/);
  assert.ok(w.jobs.probe["timeout-minutes"] > 0);
  for (const [name, job] of Object.entries(w.jobs)) assert.ok(!needs(job).includes("probe"), `${name} needs probe`);
  assert.doesNotMatch(JSON.stringify(w.jobs.verify), /needs\.probe/);
});

test("onus-verify.yml: the probe step gives --base, --blocks and --setup to onus probe and writes the summary, also when it fails", () => {
  const step = wf("onus-verify.yml").jobs.probe.steps.find((s) => s.name === "onus probe");
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-wf-")));
  try {
    const bin = join(tmp, "bin"), pr = join(tmp, "pr"), log = join(tmp, "args");
    mkdirSync(bin); mkdirSync(pr);
    writeFileSync(join(bin, "node"), `#!/bin/sh\nprintf '%s\\n' "$@" > "${log}"\necho 'probe: report'\nexit "$FAKE_EXIT"\n`);
    chmodSync(join(bin, "node"), 0o755);
    const run = (env) => {
      writeFileSync(join(tmp, "summary"), "");
      const r = spawnSync("bash", ["-e", "-c", step.run], { cwd: pr, encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, GITHUB_STEP_SUMMARY: join(tmp, "summary"), FAKE_EXIT: "0", ...env } });
      return { status: r.status, args: readFileSync(log, "utf8").trimEnd().split("\n"), summary: readFileSync(join(tmp, "summary"), "utf8") };
    };
    const plain = run({ BASE: "sprint/N9", BLOCKS: "false", SETUP: "" });
    assert.deepEqual(plain.args, ["../gate/scripts/onus.mjs", "probe", "--base", "origin/sprint/N9"]);
    assert.match(plain.summary, /probe: report/);
    const all = run({ BASE: "main", BLOCKS: "true", SETUP: "npm ci", FAKE_EXIT: "1" });
    assert.deepEqual(all.args, ["../gate/scripts/onus.mjs", "probe", "--base", "origin/main", "--blocks", "--setup", "npm ci"]);
    assert.equal(all.status, 1);
    assert.match(all.summary, /probe: report/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("onus.yml: probe is off, and the setup links the packages of ONUS_ROOT or installs them", () => {
  const job = Object.values(wf("onus.yml").jobs).find((j) => /onus-verify\.yml$/.test(j.uses));
  assert.ok(!("probe" in job.with), "onus.yml sets probe");
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-wf-")));
  try {
    const bin = join(tmp, "bin"), root = join(tmp, "root"), log = join(tmp, "npm.log");
    mkdirSync(bin); mkdirSync(join(root, "node_modules", "yaml"), { recursive: true });
    writeFileSync(join(bin, "npm"), `#!/bin/sh\necho "npm $*" >> "${log}"\n`);
    chmodSync(join(bin, "npm"), 0o755);
    // pnpm is on PATH, so the setup does not install it: npm is not called for pnpm.
    writeFileSync(join(bin, "pnpm"), "#!/bin/sh\nexit 0\n");
    chmodSync(join(bin, "pnpm"), 0o755);
    writeFileSync(log, "");
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}` };
    delete env.ONUS_ROOT;
    const copy = join(tmp, "copy"), checkout = join(tmp, "checkout");
    mkdirSync(copy); mkdirSync(checkout);
    assert.equal(spawnSync("sh", ["-c", job.with.setup], { cwd: copy, env: { ...env, ONUS_ROOT: root } }).status, 0);
    assert.equal(realpathSync(join(copy, "node_modules", "yaml")), realpathSync(join(root, "node_modules", "yaml")));
    assert.equal(readFileSync(log, "utf8"), "");
    assert.equal(spawnSync("sh", ["-c", job.with.setup], { cwd: checkout, env }).status, 0);
    assert.match(readFileSync(log, "utf8"), /^npm install --ignore-scripts/);
    // With no pnpm on PATH, the setup installs it with npm first.
    const nopnpm = join(tmp, "nopnpm");
    mkdirSync(nopnpm);
    for (const t of ["sh", "ln", "true"]) { const p = spawnSync("sh", ["-c", `command -v ${t}`], { encoding: "utf8" }).stdout.trim(); if (p) symlinkSync(p, join(nopnpm, t)); }
    symlinkSync(join(bin, "npm"), join(nopnpm, "npm"));
    writeFileSync(log, "");
    const bare = join(tmp, "bare");
    mkdirSync(bare);
    assert.equal(spawnSync(join(nopnpm, "sh"), ["-c", job.with.setup], { cwd: bare, env: { ...env, PATH: nopnpm, ONUS_ROOT: root } }).status, 0);
    assert.match(readFileSync(log, "utf8"), /^npm install -g pnpm@10 /);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("check.yml: the history step runs only for a push to main and a pull request to main", () => {
  const step = wf("check.yml").jobs.node.steps.find((s) => s.name === "Each locked check of each sprint still passes");
  assert.equal(step.if, "github.ref == 'refs/heads/main' || github.base_ref == 'main'");
});
