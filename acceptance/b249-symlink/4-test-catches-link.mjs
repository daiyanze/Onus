// Criterion: "Add a test that runs the script through a symbolic link."
// Proved by behaviour, not by a name: in a copy of the working tree, the
// guard of scripts/onus.mjs is put back to the old one (the line of the
// issue), and the project tests (`npm test`) must then fail. The copy as it
// is must pass, so the failure comes from the guard alone. The copy is in a
// real path, so no other test meets a link by chance.
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROOT, broken, check, fail, realTemp, sh } from "./lib.mjs";

const OLD = "if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {";

check(() => {
  const ls = sh("git", ["ls-files", "-co", "--exclude-standard"], { cwd: ROOT });
  if (ls.code !== 0) broken(`git ls-files: ${ls.err}`);
  const copy = (name) => {
    const to = realTemp(`onus-b249-${name}-`);
    for (const f of ls.out.split("\n").filter(Boolean)) {
      if (!existsSync(join(ROOT, f))) continue;
      mkdirSync(dirname(join(to, f)), { recursive: true });
      cpSync(join(ROOT, f), join(to, f), { verbatimSymlinks: true });
    }
    if (existsSync(join(ROOT, "node_modules"))) symlinkSync(join(ROOT, "node_modules"), join(to, "node_modules"), "dir");
    return to;
  };
  const script = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts?.test;
  if (!script) broken("package.json has no test script");
  const test = (dir) => sh("sh", ["-c", script], { cwd: dir });

  const asIs = copy("asis");
  const a = test(asIs);
  if (a.code !== 0) broken(`npm test in an unchanged copy of the working tree: exit ${a.code}; ${(a.out + a.err).slice(-400)}`);

  const mutant = copy("old-guard");
  const file = join(mutant, "scripts", "onus.mjs");
  const lines = readFileSync(file, "utf8").split("\n");
  const call = lines.findIndex((l) => l.includes("main(process.argv.slice(2))"));
  let guard = call - 1;
  while (guard >= 0 && !/^if \(.*\) \{\s*$/.test(lines[guard])) guard--;
  if (call < 0 || guard < 0) broken("scripts/onus.mjs: no top-level `if (...) {` guard before the call main(process.argv.slice(2))");
  lines[guard] = OLD;
  writeFileSync(file, lines.join("\n"));
  const m = test(mutant);
  if (m.code === 0) fail(`with the old guard put back in scripts/onus.mjs, npm test still passes: no project test runs onus.mjs through a symbolic link`);
  const failed = /^ℹ fail (\d+)/m.exec(m.out)?.[1] ?? "some";
  return `npm test passes on the working tree and fails (${failed} tests) when scripts/onus.mjs has the old guard back: a project test runs the script through a symbolic link`;
});
