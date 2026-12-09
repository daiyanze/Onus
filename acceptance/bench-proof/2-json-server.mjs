// level: surface
// Step 1, the json-server checkout. (a) A checkout at commit
// 89a34a44b7a6a5311dc84f3b8a1b8b45c0905aea, installed with
// `pnpm install --frozen-lockfile --ignore-scripts`, is used as it is: the
// self-test gets it as JSON_SERVER_REPO. (b) A checkout at another commit,
// and (c) a checkout at that commit with no dependencies installed, are
// not used: the command prepares a checkout itself under ~/.onus-bench/
// (at that commit, with node_modules as pnpm installs them) and goes on
// with it. No network: a clone of github.com/typicode/json-server comes
// from a local origin (git's insteadOf), and the real pnpm installs one
// local package. `--stage smoke --dry-run` each time.
import { existsSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { PINNED, check, fail, proof, proofNames, selftests, trialCalls, why, world } from "./lib.mjs";

const real = (p) => { try { return realpathSync(p); } catch { return p; } };
const under = (p, dir) => { const r = relative(real(dir), real(p)); return r !== "" && !r.startsWith(".."); };

await check(() => {
  proofNames();
  const w = world();
  const git = (cwd, args) => spawnSync(join(w.bin, "git"), args, { cwd, encoding: "utf8", env: { ...process.env, HOME: w.home, PATH: `${w.bin}:${process.env.PATH}` } });
  const bench = join(w.home, ".onus-bench");
  const keep = new Set(readdirSync(bench));
  const clearPrepared = () => { for (const n of readdirSync(bench)) if (!keep.has(n)) rmSync(join(bench, n), { recursive: true, force: true }); };
  const run = (what) => {
    const before = selftests(w).length;
    const r = proof(w, ["--stage", "smoke", "--dry-run"], { input: "y\n" });
    const st = selftests(w).slice(before);
    if (trialCalls(w).length) fail(`${what}: --dry-run started ${trialCalls(w).length} trials`);
    if (st.length === 0) fail(`${what}: --stage smoke --dry-run does not reach the self-test (exit ${r.status}): ${why(r)}`);
    if (!st[0].js) fail(`${what}: the self-test ran with no JSON_SERVER_REPO`);
    return { r, js: st[0].js };
  };

  // (a) Ready: used as it is.
  const a = run("a json-server checkout at the pinned commit, installed with pnpm");
  if (real(a.js) !== real(w.js)) fail(`a json-server checkout at the pinned commit, installed with pnpm, is not used as it is: the self-test got JSON_SERVER_REPO=${a.js}, not ${w.js}`);

  // A prepared checkout: under ~/.onus-bench/, at the pinned commit, with node_modules from pnpm.
  const prepared = (what, js) => {
    if (real(js) === real(w.js)) fail(`${what}: the command used that checkout all the same (JSON_SERVER_REPO=${js})`);
    if (!under(js, bench)) fail(`${what}: the self-test got JSON_SERVER_REPO=${js}, which is not under ~/.onus-bench/`);
    if (!existsSync(js)) fail(`${what}: the self-test got JSON_SERVER_REPO=${js}, which does not exist`);
    const head = (git(js, ["rev-parse", "HEAD"]).stdout ?? "").trim();
    if (head !== PINNED) fail(`${what}: the checkout it prepared (${js}) is at ${head || "no commit"}, not at ${PINNED}`);
    if (!existsSync(join(js, "node_modules/.modules.yaml")) || !existsSync(join(js, "node_modules/fake-dep"))) fail(`${what}: the checkout it prepared (${js}) has no node_modules as pnpm installs them`);
    return `~/.onus-bench/${relative(real(bench), real(js))}`;
  };

  // (b) Another commit.
  writeFileSync(join(w.js, "later.txt"), "a later commit\n");
  git(w.js, ["add", "-A"]);
  const c = git(w.js, ["-c", "user.name=c", "-c", "user.email=c@example.invalid", "commit", "-q", "-m", "later"]);
  if (c.status !== 0) fail(`fixture: could not commit in the fake json-server: ${c.stderr}`);
  const b = run("a json-server checkout at another commit");
  const bAt = prepared("a json-server checkout at another commit", b.js);
  git(w.js, ["reset", "-q", "--hard", "HEAD~1"]);
  clearPrepared();

  // (c) At the commit, no dependencies.
  rmSync(join(w.js, "node_modules"), { recursive: true, force: true });
  const cc = run("a json-server checkout at the pinned commit with no node_modules");
  const cAt = prepared("a json-server checkout at the pinned commit with no node_modules", cc.js);
  return `a ready checkout at ${PINNED.slice(0, 12)} is used as it is; a checkout at another commit and one with no dependencies are not: the command prepares its own (${bAt}; ${cAt}) at that commit with pnpm's node_modules and goes on to the self-test`;
});
