// Criterion: "Do the same check for any other script with this guard." The
// other CLIs of the repository that test import.meta.url against
// process.argv[1] (bench/scrub.mjs, bench/audit.mjs, bench/lib/token-audit.mjs,
// which ships in the plugin, and bench/review/report.mjs) run through a link
// to bench/ the same as through the real path. Each runs with no arguments:
// the usage and exit 2, or (audit.mjs) the sample table and exit 0.
import { join } from "node:path";
import { ROOT, broken, check, fail, linkTo, sh, shown } from "./lib.mjs";

const SCRIPTS = ["scrub.mjs", "audit.mjs", "lib/token-audit.mjs", "review/report.mjs"];

check(() => {
  const real = join(ROOT, "bench");
  const link = linkTo(real, "bench");
  const bad = [];
  for (const s of SCRIPTS) {
    const direct = sh("node", [join(real, s)], { cwd: ROOT });
    if (!(direct.out + direct.err).trim()) broken(`node bench/${s} through the real path printed nothing (exit ${direct.code})`);
    const linked = sh("node", [join(link, s)], { cwd: ROOT });
    if (linked.code !== direct.code || linked.out !== direct.out || linked.err !== direct.err)
      bad.push(`bench/${s}: ${shown(linked)} (real path: exit ${direct.code})`);
  }
  if (bad.length) fail(`through a symbolic link to bench/: ${bad.join("; ")}`);
  return `bench/{${SCRIPTS.join(",")}} give the same output and exit through a symbolic link to bench/ as through the real path`;
});
