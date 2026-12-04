// Criterion (the comment on the issue): the t1-hard seed, ledger.mjs, has the
// same guard, and an agent under test that runs it by its full path in
// $TMPDIR gets nothing and exit 0. Either decision fixes what the agent sees:
//   (a) the seed's guard works through a link: `node <link>/ledger.mjs
//       --version` gives the same output and exit as through the real path; or
//   (b) the bench gives the trial a real path: with TMPDIR set to a link,
//       prepare("t1-hard") returns a directory with no link in its path.
// The check passes when (a) or (b) holds.
import { copyFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, broken, check, env, fail, linkTo, realTemp, sh, shown } from "./lib.mjs";

check(() => {
  // (a) the seed through a link
  const seed = realTemp("onus-b249-seed-");
  copyFileSync(join(ROOT, "bench", "themes", "t1-hard", "seed", "ledger.mjs"), join(seed, "ledger.mjs"));
  const runEnv = { ...env, LEDGER_FILE: join(seed, "ledger.json") };
  const direct = sh("node", [join(seed, "ledger.mjs"), "--version"], { cwd: seed, env: runEnv });
  if (!(direct.out + direct.err).trim()) broken(`node ledger.mjs --version through the real path printed nothing (exit ${direct.code})`);
  const linked = sh("node", [join(linkTo(seed), "ledger.mjs"), "--version"], { cwd: seed, env: runEnv });
  const a = linked.code === direct.code && linked.out === direct.out && linked.err === direct.err;
  if (a) return `ledger.mjs --version through a symbolic link gives the same output and exit (${direct.code}) as through the real path`;

  // (b) the trial project of the bench, with TMPDIR a link
  const tmp = linkTo(realTemp("onus-b249-tmp-"));
  const code = `const m = await import(${JSON.stringify(pathToFileURL(join(ROOT, "bench", "lib", "workspace.mjs")).href)}); console.log(m.prepare("t1-hard").dir);`;
  const p = sh("node", ["--input-type=module", "-e", code], { cwd: ROOT, env: { ...env, TMPDIR: `${tmp}/` } });
  const dir = p.out.trim().split("\n").pop();
  if (p.code !== 0 || !dir) broken(`prepare("t1-hard") with TMPDIR=${tmp}/: exit ${p.code}, ${p.err.slice(-300)}`);
  const b = realpathSync(dir) === dir;
  if (b) return `with TMPDIR set to a symbolic link, the bench gives the t1-hard trial a real path (${dir}), so a full-path run of ledger.mjs works`;

  fail(`(a) ledger.mjs --version through a link: ${shown(linked)} (real path: ${shown(direct)}); (b) with TMPDIR a link, the t1-hard trial is at ${dir}, which is a link to ${realpathSync(dir)}`);
});
