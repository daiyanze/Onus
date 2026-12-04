// Criterion: `scripts/onus.mjs` runs `main` when Node runs it through a path
// with a symbolic link, the same as through its real path. Two cases: a link
// to a temporary directory that holds copies of onus.mjs and onus-more.mjs
// (the reproduction of the issue), and a link to the repository's scripts/.
import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, broken, check, fail, linkTo, realTemp, sh, shown } from "./lib.mjs";

check(() => {
  const copies = realTemp();
  for (const f of ["onus.mjs", "onus-more.mjs"]) copyFileSync(join(ROOT, "scripts", f), join(copies, f));
  const cases = [
    ["a linked temporary directory with copies", copies, linkTo(copies)],
    ["a link to the repository's scripts/", join(ROOT, "scripts"), linkTo(join(ROOT, "scripts"))],
  ];
  const cwd = ROOT;
  const lines = [];
  for (const [what, real, link] of cases) {
    const direct = sh("node", [join(real, "onus.mjs"), "--version"], { cwd });
    if (direct.code === 0 || !direct.err.trim()) broken(`node ${real}/onus.mjs --version: wanted the usage and exit not 0, got ${shown(direct)}`);
    const linked = sh("node", [join(link, "onus.mjs"), "--version"], { cwd });
    if (linked.code !== direct.code || linked.err !== direct.err || linked.out !== direct.out)
      fail(`through ${what} (${link}/onus.mjs --version): ${shown(linked)}; through the real path: ${shown(direct)}`);
    lines.push(`${what}: exit ${linked.code} with the usage`);
  }
  return `onus.mjs --version through a symbolic link gives the same output and exit as through the real path (${lines.join("; ")})`;
});
